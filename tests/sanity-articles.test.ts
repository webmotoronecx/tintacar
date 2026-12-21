import { afterEach, describe, expect, test, vi } from "vitest";
import { getArticle, getArticleSummaries, getBundledSummaries } from "@/lib/articles";
import { bodyToHtml, fetchSanityArticles, toSydneyTime } from "@/lib/sanity-articles";
import { searchSite } from "@/lib/search";
import { NextRequest } from "next/server";

vi.mock("next/cache", () => ({ revalidateTag: vi.fn() }));
const { revalidateTag } = await import("next/cache");
const { POST } = await import("@/app/api/revalidate/articles/route");

const block = (text: string, extra: Record<string, unknown> = {}) => ({
  _type: "block", _key: text.slice(0, 8), style: "normal", markDefs: [], children: [{ _type: "span", _key: "s", text, marks: [] }], ...extra,
});

const doc = (overrides: Record<string, unknown> = {}) => ({
  slug: "new-tint-laws-2027",
  title: "New tint laws for 2027",
  excerpt: "What changes this year.",
  date: "2027-01-05T03:00:00Z",
  group: "car",
  categories: ["car-window-tinting"],
  seoTitle: null,
  metaDescription: null,
  _updatedAt: "2027-01-06T01:30:00Z",
  image: null,
  body: [block("A brand new article about zqxwlaws.")],
  ...overrides,
});

function mockSanity(result: unknown[]) {
  vi.stubEnv("SANITY_PROJECT_ID", "abc123");
  const fetchMock = vi.fn<(url: string) => Promise<Response>>(async () => Response.json({ result }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("Sanity article body", () => {
  test("escapes text and keeps only safe links", () => {
    const html = bodyToHtml([
      block("<script>alert(1)</script>"),
      {
        ...block("click"),
        markDefs: [{ _type: "link", _key: "l1", href: "javascript:alert(1)" }],
        children: [{ _type: "span", _key: "s", text: "click", marks: ["l1"] }],
      },
      {
        ...block("site"),
        markDefs: [{ _type: "link", _key: "l2", href: "https://example.com/?a=1&b=2" }],
        children: [{ _type: "span", _key: "s", text: "site", marks: ["l2"] }],
      },
    ]);
    expect(html).toContain("&lt;script&gt;");
    expect(html).not.toContain("javascript:");
    expect(html).toContain('<a href="https://example.com/?a=1&amp;b=2" target="_blank" rel="noopener noreferrer">site</a>');
  });

  test("renders headings, lists and images sized for the article column", () => {
    const html = bodyToHtml([
      block("Heading", { style: "h2" }),
      block("Point", { listItem: "bullet", level: 1 }),
      { _type: "image", _key: "i", alt: 'Tinted "car"', src: "https://cdn.sanity.io/images/abc/production/x.jpg", width: 2000, height: 1000 },
    ]);
    expect(html).toContain("<h2>Heading</h2>");
    expect(html).toContain("<ul><li>Point</li></ul>");
    expect(html).toContain('src="https://cdn.sanity.io/images/abc/production/x.jpg?w=1080&amp;fit=max&amp;auto=format"');
    expect(html).toContain('width="2000" height="1000" alt="Tinted &quot;car&quot;" loading="lazy"');
  });

  test("dates become Sydney wall-clock time like the WordPress articles", () => {
    expect(toSydneyTime("2027-01-05T03:00:00Z")).toBe("2027-01-05T14:00:00"); // AEDT, UTC+11
    expect(toSydneyTime("2027-07-01T00:00:00Z")).toBe("2027-07-01T10:00:00"); // AEST, UTC+10
  });
});

describe("reading articles from Sanity", () => {
  test("without a project id the site uses only the copied articles, with no network call", async () => {
    vi.stubEnv("SANITY_PROJECT_ID", "");
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);
    expect(await fetchSanityArticles()).toBeNull();
    expect(await getArticleSummaries()).toEqual(getBundledSummaries());
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("an unreachable Sanity fails the page on the live site, so Next.js keeps the last good one", async () => {
    vi.stubEnv("SANITY_PROJECT_ID", "abc123");
    vi.stubGlobal("fetch", vi.fn(async () => new Response("down", { status: 503 })));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    await expect(fetchSanityArticles()).rejects.toThrow("Sanity not readable");
    await expect(getArticleSummaries()).rejects.toThrow("Sanity not readable");
    await expect(getArticle("car-window-uv-protection")).rejects.toThrow("Sanity not readable");
    // Search isn't cached, so it searches the copied articles instead
    expect((await searchSite("uv protection")).length).toBeGreaterThan(0);
  });

  test("an unreachable Sanity doesn't fail a build", async () => {
    vi.stubEnv("SANITY_PROJECT_ID", "abc123");
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    const fetchMock = vi.fn(async () => new Response("down", { status: 503 }));
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await fetchSanityArticles()).toBeNull();
    expect(await getArticleSummaries()).toHaveLength(getBundledSummaries().length);
    // Asked once; the rest of the build doesn't wait on it again
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  test("new articles join the list, page, search and category counts; a bad document is skipped", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
    const fetchMock = mockSanity([doc(), doc({ slug: "Bad Slug!" })]);

    const summaries = await getArticleSummaries();
    expect(summaries).toHaveLength(getBundledSummaries().length + 1);
    expect(summaries[0]).toMatchObject({ slug: "new-tint-laws-2027", date: "2027-01-05T14:00:00", group: "car" });

    const article = await getArticle("new-tint-laws-2027");
    expect(article?.html).toContain("<p>A brand new article about zqxwlaws.</p>");
    expect(article?.modified).toBe("2027-01-06T12:30:00");
    expect((await searchSite("zqxwlaws")).map((r) => r.href)).toEqual(["/articles/new-tint-laws-2027/"]);
    expect(fetchMock.mock.calls[0][0]).toContain("https://abc123.api.sanity.io/");
  });

  test("a Sanity article with a copied article's slug replaces it everywhere", async () => {
    const copied = getBundledSummaries()[0];
    mockSanity([doc({ slug: copied.slug, title: "Rewritten in the Studio" })]);

    const summaries = await getArticleSummaries();
    expect(summaries).toHaveLength(getBundledSummaries().length);
    expect(summaries.filter((s) => s.slug === copied.slug).map((s) => s.title)).toEqual(["Rewritten in the Studio"]);
    expect((await getArticle(copied.slug))?.title).toBe("Rewritten in the Studio");
    expect((await searchSite("Rewritten in the Studio")).filter((r) => r.href === `/articles/${copied.slug}/`)).toHaveLength(1);
  });
});

describe("POST /api/revalidate/articles/", () => {
  const call = (auth?: string) =>
    POST(new NextRequest("http://localhost/api/revalidate/articles/", { method: "POST", headers: auth ? { authorization: auth } : {} }));
  test("refreshes the articles with the shared secret", async () => {
    vi.stubEnv("SANITY_REVALIDATE_SECRET", "s3cret-value-1234");
    expect((await call("Bearer s3cret-value-1234")).status).toBe(200);
    expect(revalidateTag).toHaveBeenCalledWith("articles", "max");
  });
  test("refuses without it, or when none is set", async () => {
    vi.stubEnv("SANITY_REVALIDATE_SECRET", "s3cret-value-1234");
    expect((await call("Bearer wrong")).status).toBe(401);
    expect((await call()).status).toBe(401);
    vi.stubEnv("SANITY_REVALIDATE_SECRET", "");
    expect((await call("Bearer ")).status).toBe(401);
  });
});
