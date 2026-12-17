import { afterEach, describe, expect, test, vi } from "vitest";
import { fetchStorePageIntro, introToBlocks } from "@/lib/store-intro";

// Same cases as the portal's parser (tintacar-quote-portal apps/portal/features/site-settings/lib/intro.test.ts).
describe("introToBlocks", () => {
  test("blank lines make paragraphs", () => {
    expect(introToBlocks("One\n\n\nTwo\nstill two")).toEqual([
      { kind: "p", parts: [{ text: "One" }] },
      { kind: "p", parts: [{ text: "Two\nstill two" }] },
    ]);
  });
  test("**bold** and links to site paths or https", () => {
    expect(introToBlocks("**Best range** of tints. [Find a store](/contact-a-store/) or [Google](https://g.co/x).")).toEqual([
      { kind: "p", parts: [{ text: "Best range", bold: true }, { text: " of tints. " }, { text: "Find a store", href: "/contact-a-store/" },
        { text: " or " }, { text: "Google", href: "https://g.co/x" }, { text: "." }] },
    ]);
  });
  test("other links stay as plain text", () => {
    expect(introToBlocks("[x](javascript:alert(1)) and [y](http://a.com)")).toEqual([
      { kind: "p", parts: [{ text: "[x](javascript:alert(1)) and [y](http://a.com)" }] },
    ]);
  });
  test("an unclosed ** and HTML are just text", () => {
    expect(introToBlocks("Save **now <script>alert(1)</script>")).toEqual([
      { kind: "p", parts: [{ text: "Save **now <script>alert(1)</script>" }] },
    ]);
  });
  test("nothing in, nothing out", () => {
    expect(introToBlocks("  \n\n ")).toEqual([]);
  });
});

describe("fetchStorePageIntro", () => {
  afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });
  test("reads store_page_intro with the public key", async () => {
    vi.stubEnv("SUPABASE_URL", "https://db.example.com");
    vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
    const fetchMock = vi.fn(async () => Response.json("**Hi**"));
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchStorePageIntro()).toBe("**Hi**");
    expect((fetchMock.mock.calls[0] as unknown as [string])[0]).toBe("https://db.example.com/rest/v1/rpc/store_page_intro");
  });
  test("not set up, an error or an older database → null", async () => {
    vi.stubEnv("SUPABASE_URL", "");
    expect(await fetchStorePageIntro()).toBeNull();
    vi.stubEnv("SUPABASE_URL", "https://db.example.com");
    vi.stubEnv("SUPABASE_ANON_KEY", "anon-key");
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.stubGlobal("fetch", vi.fn(async () => new Response("no such function", { status: 404 })));
    expect(await fetchStorePageIntro()).toBeNull();
  });
});

describe("withIntro", async () => {
  const { withIntro, getBundledStores } = await import("@/lib/stores");
  const stores = getBundledStores().slice(0, 2);
  test("the portal's wording goes on every store", () => {
    const out = withIntro(stores, "**Hi**\n\nThere");
    expect(out.every((s) => s.intro?.length === 2)).toBe(true);
    expect(out[0].descriptionHtml).toBe(stores[0].descriptionHtml);
  });
  test("none set or unreadable → the page's own wording", () => {
    expect(withIntro(stores, "").every((s) => s.intro === undefined)).toBe(true);
    expect(withIntro(stores, null).every((s) => s.intro === undefined)).toBe(true);
  });
});
