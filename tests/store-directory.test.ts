import { NextRequest } from "next/server";
import { afterEach, describe, expect, test, vi } from "vitest";
import { getBundledStores } from "@/lib/stores";
import { fetchStoreDirectory, formatTime, mergeStores, toServiceGroups, toStoreHours, type DirectoryRow } from "@/lib/store-directory";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
const { revalidateTag } = await import("next/cache");
const { POST } = await import("@/app/api/revalidate/stores/route");

const fyshwick = getBundledStores().find((s) => s.sparkId === "339")!;
const row = (over: Partial<DirectoryRow> = {}): DirectoryRow => ({
  id: "a0000000-0000-4000-8000-000000000339",
  store_number: "339",
  name: "Fyshwick",
  street: "5/1 Kembla Street",
  suburb: "Fyshwick",
  state: "ACT",
  postcode: "2609",
  phone: "02 6171 0657",
  public_email: "",
  lat: -35.3,
  lng: 149.1,
  hours: { Mon: "08:00-17:00", Sat: "08:30-12:00", Sun: null },
  hours_notes: { Sat: "By appointment", Sun: null, Tue: "By appointment" },
  services: ["tint", "ppf", "dashcam"],
  active: true,
  ...over,
});

describe("hours", () => {
  test("times are written the site's way", () => {
    expect(formatTime("08:00")).toBe("8am");
    expect(formatTime("08:30")).toBe("8.30am");
    expect(formatTime("12:00")).toBe("12pm");
    expect(formatTime("17:30")).toBe("5.30pm");
  });
  test("a week from the portal's hours and notes", () => {
    const week = toStoreHours(row().hours, row().hours_notes);
    expect(week.map((d) => d.day)).toEqual(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]);
    expect(week[0].hours).toBe("8am – 5pm");
    expect(week[1].hours).toBe("By appointment");
    expect(week[5].hours).toBe("8.30am – 12pm (By appointment)");
    expect(week[6].hours).toBe("closed");
  });
});

test("services keep to what the store offers", () => {
  expect(toServiceGroups(["tint", "ppf"]).map((g) => [g.title, g.items.length])).toEqual([["Car Tinting", 3], ["Paint Protection", 1]]);
  expect(toServiceGroups(["home"]).map((g) => g.title)).toEqual(["Home Window Tinting by Tint a Car"]);
});

describe("mergeStores", () => {
  test("portal facts over the website's page content", () => {
    const { open } = mergeStores(getBundledStores(), [row({ phone: "02 0000 0000", street: "1 New Street" })], "Tint a Car");
    expect(open).toHaveLength(1);
    const store = open[0];
    expect(store.name).toBe("Tint a Car Fyshwick");
    expect(store.phone).toBe("02 0000 0000");
    expect(store.address.street).toBe("1 New Street");
    expect(store.slug).toBe(fyshwick.slug);
    expect(store.descriptionHtml).toBe(fyshwick.descriptionHtml);
    expect(store.seo).toEqual(fyshwick.seo);
    expect(store.email).toBe(fyshwick.email); // Quick Quote inbox stays as it is
    expect(store.quoteId).toBe("339");
  });
  test("socials and SEO from the portal when set, else the page's own", () => {
    const set = mergeStores(getBundledStores(), [row({ facebook_url: "https://www.facebook.com/new/", seo_title: "New title", seo_description: null })], "Tint a Car").open[0];
    expect(set.socials.facebook).toBe("https://www.facebook.com/new/");
    expect(set.socials.instagram).toBe(fyshwick.socials.instagram);
    expect(set.seo).toEqual({ title: "New title", description: fyshwick.seo.description });
    const unset = mergeStores(getBundledStores(), [row()], "Tint a Car").open[0];
    expect(unset.socials).toEqual(fyshwick.socials);
    expect(unset.seo).toEqual(fyshwick.seo);
  });
  test("a link the store cleared in the portal is hidden, not the website's old one", () => {
    const store = mergeStores(getBundledStores(), [row({ facebook_url: "", instagram_url: null })], "Tint a Car").open[0];
    expect(store.socials.facebook).toBeUndefined();
    expect(store.socials.instagram).toBe(fyshwick.socials.instagram);
  });
  test("a closed store leaves the list and its page redirects", () => {
    const { open, closedSlugs } = mergeStores(getBundledStores(), [row({ active: false })], "Tint a Car");
    expect(open).toHaveLength(0);
    expect(closedSlugs.has(fyshwick.slug)).toBe(true);
  });
  test("a store added in the portal gets a page", () => {
    const { open } = mergeStores(getBundledStores(), [row({ id: "b0000000-0000-4000-8000-000000000001", store_number: null, name: "Port Melbourne" })], "Tint a Car");
    expect(open[0].slug).toBe("port-melbourne");
    expect(open[0].quoteId).toBe("b0000000-0000-4000-8000-000000000001");
    expect(open[0].name).toBe("Tint a Car Port Melbourne");
  });
});

describe("fetchStoreDirectory", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
  test("not set up → null (the website uses stores.json)", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect(await fetchStoreDirectory()).toBeNull();
  });
  test("reads the portal's list with the public key", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example.com/");
    vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
    const fetchMock = vi.fn(async () => Response.json([row()]));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchStoreDirectory()).toHaveLength(1);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("https://db.example.com/rest/v1/rpc/store_directory");
    expect((init.headers as Record<string, string>).apikey).toBe("anon-key");
  });
  test("an error or an unexpected answer → null", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example.com");
    vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
    expect(await fetchStoreDirectory()).toBeNull();
    vi.stubGlobal("fetch", vi.fn(async () => Response.json([{ name: "no id" }])));
    expect(await fetchStoreDirectory()).toBeNull();
  });
});

describe("POST /api/revalidate/stores/", () => {
  afterEach(() => vi.unstubAllEnvs());
  const call = (auth?: string) =>
    POST(new NextRequest("http://localhost/api/revalidate/stores/", { method: "POST", headers: auth ? { authorization: auth } : {} }));
  test("refreshes the store pages with the shared secret", async () => {
    vi.stubEnv("STORES_REVALIDATE_SECRET", "s3cret-value-1234");
    expect((await call("Bearer s3cret-value-1234")).status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("stores", { expire: 0 });
  });
  test("refuses without it, or when none is set", async () => {
    vi.stubEnv("STORES_REVALIDATE_SECRET", "s3cret-value-1234");
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call()).status).toBe(401);
    vi.stubEnv("STORES_REVALIDATE_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });
});
