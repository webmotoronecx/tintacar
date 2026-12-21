import { z } from "zod";
import { closureSchema } from "./store-closures";
import type { Store, StoreHours, StoreServiceGroup } from "@/types/content";

/*
 * Store facts from the franchise portal's database (Supabase, function store_directory(), migration 43 in
 * tintacar-quote-portal). The portal is where stores, state managers and head office edit them; the website keeps its
 * own page wording, SEO and social links in content/stores.json and takes everything else from here.
 */

export const STORES_TAG = "stores";
const TIMEOUT_MS = 5000;

const day = z.string().regex(/^\d{2}:\d{2}-\d{2}:\d{2}$/).nullable().optional();
const note = z.string().nullable().optional();
const WEEK = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] as const;

export const directoryRowSchema = z.object({
  id: z.string().uuid(),
  store_number: z.string().nullable(),
  name: z.string().min(1),
  street: z.string(),
  suburb: z.string(),
  state: z.string(),
  postcode: z.string(),
  phone: z.string(),
  public_email: z.string(),
  lat: z.number().nullable(),
  lng: z.number().nullable(),
  hours: z.object(Object.fromEntries(WEEK.map((d) => [d, day]))).partial(),
  hours_notes: z.object(Object.fromEntries(WEEK.map((d) => [d, note]))).partial(),
  services: z.array(z.string()),
  active: z.boolean(),
  // Migration 44 on (optional so an older database still parses): null = the website keeps its own value;
  // a social link of "" = the store has none.
  facebook_url: z.string().nullable().optional(),
  instagram_url: z.string().nullable().optional(),
  seo_title: z.string().nullable().optional(),
  seo_description: z.string().nullable().optional(),
  google_place_id: z.string().nullable().optional(),
  // Migration 47 on: closed days from yesterday for 60 days (own closures + public holidays).
  closures: z.array(closureSchema).catch([]).optional(),
});
export type DirectoryRow = z.infer<typeof directoryRowSchema>;

/**
 * The portal's store list, or null when it isn't set up or can't be read (the website then uses content/stores.json).
 * Cached for an hour and refreshed at once when the portal saves a store (POST /api/revalidate/stores/).
 */
export async function fetchStoreDirectory(): Promise<DirectoryRow[] | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/store_directory`, {
      headers: { apikey: key, authorization: `Bearer ${key}`, accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS),
      next: { revalidate: 3600, tags: [STORES_TAG] },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows = z.array(directoryRowSchema).safeParse(await res.json());
    if (!rows.success || rows.data.length === 0) throw new Error("unexpected store list");
    return rows.data;
  } catch (error) {
    console.warn("[stores] portal store list not readable, using stores.json:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

const DAY_NAMES: Record<(typeof WEEK)[number], string> = {
  Mon: "Monday", Tue: "Tuesday", Wed: "Wednesday", Thu: "Thursday", Fri: "Friday", Sat: "Saturday", Sun: "Sunday",
};

/** "08:30" → "8.30am", "12:00" → "12pm", "17:00" → "5pm" (the site's usual way of writing times) */
export function formatTime(hhmm: string): string {
  const [h, m] = hhmm.split(":").map(Number);
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}${m ? `.${String(m).padStart(2, "0")}` : ""}${h < 12 ? "am" : "pm"}`;
}

/** One week of the portal's hours as the store page shows them: "8am – 5pm", "By appointment", "closed". */
export function toStoreHours(hours: DirectoryRow["hours"], notes: DirectoryRow["hours_notes"]): StoreHours[] {
  return WEEK.map((d) => {
    const range = hours[d];
    const text = notes[d]?.trim();
    const times = range ? range.split("-").map(formatTime).join(" – ") : null;
    const line = times && text ? `${times} (${text})` : (times ?? text ?? "closed");
    return { day: DAY_NAMES[d], hours: line };
  });
}

// The website's service lists, kept to what each store actually offers (portal service ids)
const CAR = { title: "Car Tinting", items: ["Octane", "Spectre", "Black Panther"] };
const PAINT: Record<string, string> = { elitex: "Elite X Ceramic Surface Paint Protection", ppf: "Paint Protection Film (PPF)" };
const HOME = {
  title: "Home Window Tinting by Tint a Car",
  items: ["Reduce Heat and Glare", "Increase Privacy", "UV Protection", "Decorative Films", "Safety & Security Films", "Low-E window Films"],
};

export function toServiceGroups(services: string[]): StoreServiceGroup[] {
  const paint = ["elitex", "ppf"].filter((s) => services.includes(s)).map((s) => PAINT[s]);
  return [
    ...(services.includes("tint") ? [CAR] : []),
    ...(paint.length ? [{ title: "Paint Protection", items: paint }] : []),
    ...(services.includes("home") ? [HOME] : []),
  ];
}

/** The portal's link: "" = the store has none (hide it), null / missing = not set there (keep the website's own). */
function portalLink(portal: string | null | undefined, own: string | undefined): string | undefined {
  if (portal === null || portal === undefined) return own;
  return portal || undefined;
}

const slugify = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** A store as the website shows it: the portal's facts over the website's own page content (when it has any). */
export function toStore(row: DirectoryRow, page: Store | undefined, brand: string): Store {
  const base: Store = page ?? {
    slug: slugify(row.name),
    name: "",
    address: { street: "", suburb: "", state: "", postcode: "" },
    email: row.public_email,
    sparkId: row.store_number ?? "",
    hours: [],
    services: [],
    socials: {},
    seo: { title: "", description: "" },
  };
  return {
    ...base,
    name: `${brand} ${row.name}`,
    address: { street: row.street, suburb: row.suburb, state: row.state, postcode: row.postcode },
    phone: row.phone || base.phone,
    lat: row.lat ?? base.lat,
    lng: row.lng ?? base.lng,
    hours: toStoreHours(row.hours, row.hours_notes),
    services: toServiceGroups(row.services),
    socials: { facebook: portalLink(row.facebook_url, base.socials.facebook), instagram: portalLink(row.instagram_url, base.socials.instagram) },
    seo: { title: row.seo_title || base.seo.title, description: row.seo_description || base.seo.description },
    quoteId: row.store_number ?? row.id,
    portalId: row.id,
    googlePlaceId: row.google_place_id || base.googlePlaceId,
    closures: row.closures ?? [],
  };
}

export type StoreList = { open: Store[]; closedSlugs: Set<string> };

/**
 * The website's store list from the portal's: open stores (with any new ones the portal added), and the pages of
 * closed ones so they can redirect. Stores are matched by the live store number (sparkId = store_number).
 */
export function mergeStores(pages: Store[], rows: DirectoryRow[], brand: string): StoreList {
  const byNumber = new Map(pages.map((p) => [p.sparkId, p]));
  const open: Store[] = [];
  const closedSlugs = new Set<string>();
  const taken = new Set<string>();
  for (const row of rows) {
    const page = row.store_number ? byNumber.get(row.store_number) : undefined;
    if (!row.active) {
      if (page) closedSlugs.add(page.slug);
      continue;
    }
    const store = toStore(row, page, brand);
    if (taken.has(store.slug)) continue; // two new stores with the same name: the first keeps the address
    taken.add(store.slug);
    open.push(store);
  }
  return { open, closedSlugs };
}
