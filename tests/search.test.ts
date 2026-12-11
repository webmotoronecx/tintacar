import { describe, expect, test } from "vitest";
import { searchSite } from "@/lib/search";

describe("site search", () => {
  test("finds pages and articles, best title matches first", () => {
    const results = searchSite("Paint Protection Film");
    expect(results[0].title.toLowerCase()).toContain("paint protection film");
    expect(results.some((r) => r.kind === "Page" && r.href === "/protection-products/paint-protection-film/")).toBe(true);
    expect(results.some((r) => r.kind === "Article" && r.date)).toBe(true);
  });

  test("searches body text and needs every word to match", () => {
    expect(searchSite("houseboat").some((r) => r.href === "/articles/houseboat-window-tinting/")).toBe(true);
    expect(searchSite("ceramic qqzzxx")).toEqual([]);
  });

  test("ignores blank queries and pages that only work with a store", () => {
    expect(searchSite("   ")).toEqual([]);
    expect(searchSite("quote").some((r) => r.href.startsWith("/quick-quote/"))).toBe(false);
  });
});
