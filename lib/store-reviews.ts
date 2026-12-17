import { z } from "zod";
import reviewsData from "@/content/store-reviews.json";
import type { Store } from "@/types/content";
import type { Review } from "@/types/sections";
import { STORES_TAG } from "@/lib/store-directory";

// Google reviews per store: the franchise portal's nightly Google sync (store_reviews(), newest good written ones),
// else the copy from the old WordPress reviews widget cache in content/store-reviews.json
const storeReviewsSchema = z.record(
  z.string(),
  z.object({
    placeId: z.string().min(1),
    url: z.url(),
    reviews: z.array(
      z.object({
        author: z.string().min(1),
        rating: z.number().int().min(1).max(5),
        date: z.iso.date(),
        text: z.string().min(1),
      }),
    ),
  }),
);

export type StoreReviews = {
  reviews: Review[];
  /** The store's Google Maps listing */
  url: string;
  writeReviewUrl: string;
};

let cache: z.infer<typeof storeReviewsSchema> | null = null;

function allStoreReviews() {
  if (!cache) {
    const result = storeReviewsSchema.safeParse(reviewsData);
    if (!result.success) throw new Error(`Invalid content in store-reviews.json: ${result.error.message}`);
    cache = result.data;
  }
  return cache;
}

const MONTH_YEAR = new Intl.DateTimeFormat("en-AU", { month: "long", year: "numeric", timeZone: "UTC" });

export function getStoreReviews(slug: string): StoreReviews | undefined {
  const entry = allStoreReviews()[slug];
  if (!entry || entry.reviews.length === 0) return undefined;
  return {
    reviews: entry.reviews.map((review) => ({ ...review, date: MONTH_YEAR.format(new Date(review.date)) })),
    url: entry.url,
    writeReviewUrl: `https://search.google.com/local/writereview?placeid=${encodeURIComponent(entry.placeId)}`,
  };
}

export function storeReviewSlugs(): string[] {
  return Object.keys(allStoreReviews());
}

// ---------- the portal's synced reviews ----------
const portalReviewSchema = z.object({
  author_name: z.string().min(1),
  rating: z.number().int().min(1).max(5),
  text: z.string().min(1),
  created_at_google: z.string().nullable(),
});

/** The store's synced reviews (at most 6, 4–5 stars, written, not hidden: the database decides), or null if unreadable. */
async function fetchPortalReviews(portalId: string): Promise<Review[] | null> {
  const url = process.env.SUPABASE_URL?.replace(/\/+$/, "");
  const key = process.env.SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/store_reviews?p_store=${encodeURIComponent(portalId)}`, {
      headers: { apikey: key, authorization: `Bearer ${key}`, accept: "application/json" },
      signal: AbortSignal.timeout(5000),
      next: { revalidate: 3600, tags: [STORES_TAG] },
    });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const rows: unknown = await res.json();
    if (!Array.isArray(rows)) throw new Error("unexpected reviews");
    return rows.flatMap((r) => {
      const ok = portalReviewSchema.safeParse(r);
      if (!ok.success) return [];
      const { author_name, rating, text, created_at_google } = ok.data;
      return [{ author: author_name, rating, text, ...(created_at_google ? { date: MONTH_YEAR.format(new Date(created_at_google)) } : {}) }];
    });
  } catch (error) {
    console.warn("[reviews] portal reviews not readable, using store-reviews.json:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}

/** Reviews for a store page: the portal's synced ones when it has any, else the website's own file. */
export async function getStoreReviewsFor(store: Store): Promise<StoreReviews | undefined> {
  const file = getStoreReviews(store.slug);
  if (!store.portalId) return file;
  const synced = await fetchPortalReviews(store.portalId);
  if (!synced || synced.length === 0) return file;
  const placeId = store.googlePlaceId;
  return {
    reviews: synced,
    url: placeId ? `https://www.google.com/maps/place/?q=place_id:${encodeURIComponent(placeId)}`
      : file?.url ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.name)}`,
    writeReviewUrl: placeId ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(placeId)}`
      : file?.writeReviewUrl ?? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(store.name)}`,
  };
}
