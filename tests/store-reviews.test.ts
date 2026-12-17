import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { getBundledStores } from "@/lib/stores";
import { getStoreReviews, getStoreReviewsFor } from "@/lib/store-reviews";

const fyshwick = { ...getBundledStores().find((s) => s.sparkId === "339")!, portalId: "a0000000-0000-4000-8000-000000000339" };
const portalRows = [
  { author_name: "Ann", author_photo_url: null, rating: 5, text: "Great job", created_at_google: "2026-12-10T00:00:00Z" },
  { author_name: "Dan", author_photo_url: null, rating: 4, text: "Quick and tidy", created_at_google: "2026-11-02T00:00:00Z" },
];
const respond = (body: unknown, status = 200) => vi.fn<typeof fetch>().mockResolvedValue(new Response(JSON.stringify(body), { status }));

beforeEach(() => {
  vi.stubEnv("SUPABASE_URL", "https://db.example.supabase.co");
  vi.stubEnv("SUPABASE_ANON_KEY", "anon");
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("getStoreReviewsFor", () => {
  test("the portal's synced reviews are used when it has some", async () => {
    const f = respond(portalRows);
    vi.stubGlobal("fetch", f);
    const out = await getStoreReviewsFor({ ...fyshwick, googlePlaceId: "PLACE1" });
    expect(out?.reviews).toEqual([
      { author: "Ann", rating: 5, text: "Great job", date: "December 2026" },
      { author: "Dan", rating: 4, text: "Quick and tidy", date: "November 2026" },
    ]);
    expect(out?.writeReviewUrl).toBe("https://search.google.com/local/writereview?placeid=PLACE1");
    expect(out?.url).toBe("https://www.google.com/maps/place/?q=place_id:PLACE1");
    expect(String(f.mock.calls[0]?.[0])).toBe("https://db.example.supabase.co/rest/v1/rpc/store_reviews?p_store=a0000000-0000-4000-8000-000000000339");
  });
  test("no synced reviews → the website's own file", async () => {
    vi.stubGlobal("fetch", respond([]));
    expect(await getStoreReviewsFor(fyshwick)).toEqual(getStoreReviews(fyshwick.slug));
  });
  test("the portal can't be read → the website's own file", async () => {
    vi.stubGlobal("fetch", vi.fn<typeof fetch>().mockRejectedValue(new Error("down")));
    expect(await getStoreReviewsFor(fyshwick)).toEqual(getStoreReviews(fyshwick.slug));
    vi.stubGlobal("fetch", respond({ message: "nope" }, 404));
    expect(await getStoreReviewsFor(fyshwick)).toEqual(getStoreReviews(fyshwick.slug));
  });
  test("a store the portal doesn't know (no portal id) → the file, without asking", async () => {
    const f = respond(portalRows);
    vi.stubGlobal("fetch", f);
    const bundled = { ...fyshwick, portalId: undefined };
    expect(await getStoreReviewsFor(bundled)).toEqual(getStoreReviews(fyshwick.slug));
    expect(f).not.toHaveBeenCalled();
  });
  test("an odd row (bad rating, no text) is dropped, not shown", async () => {
    vi.stubGlobal("fetch", respond([...portalRows, { author_name: "X", author_photo_url: null, rating: 9, text: null, created_at_google: null }]));
    expect((await getStoreReviewsFor(fyshwick))?.reviews).toHaveLength(2);
  });
});
