import { describe, expect, test } from "vitest";
import { searchSite } from "@/lib/search";

describe("site search", () => {
  test("finds pages and articles, best title matches first", async () => {
    const results = await searchSite("Paint Protection Film");
    expect(results[0].title.toLowerCase()).toContain("paint protection film");
    expect(results.some((r) => r.kind === "Page" && r.href === "/protection-products/paint-protection-film/")).toBe(true);
    expect(results.some((r) => r.kind === "Article" && r.date)).toBe(true);
  });

  test("searches body text and needs every word to match", async () => {
    expect((await searchSite("houseboat")).some((r) => r.href === "/articles/houseboat-window-tinting/")).toBe(true);
    expect(await searchSite("ceramic qqzzxx")).toEqual([]);
  });

  test("ignores blank queries and pages that only work with a store", async () => {
    expect(await searchSite("   ")).toEqual([]);
    expect((await searchSite("quote")).some((r) => r.href.startsWith("/quick-quote/"))).toBe(false);
  });
});
