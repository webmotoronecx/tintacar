import fs from "node:fs";
import path from "node:path";
import { describe, expect, test } from "vitest";
import { loadRedirects } from "@/config/redirects";
import nextConfig from "@/next.config";
import { siteConfig } from "@/config/site.config";
import { categoryPageCount, getArticle, getArticleCategories, getArticleCategory, getArticlesByGroup, getBundledArticle, getBundledSummaries } from "@/lib/articles";
import { getAllPages } from "@/lib/pages";
import { getStoreReviews, storeReviewSlugs } from "@/lib/store-reviews";
import { directionsUrl, formatAddress, getBundledStores, mapEmbedUrl } from "@/lib/stores";

// stores.json as committed (the portal's live facts are tested in store-directory.test.ts)
const getStores = getBundledStores;
const getStoreBySlug = (slug: string) => getBundledStores().find((store) => store.slug === slug);
import oldMediaUrls from "./fixtures/old-media-urls.json";

const PUBLIC_DIR = path.join(process.cwd(), "public");

// Collects every string value under a key from nested page data
function collect(value: unknown, key: string, found: string[] = []): string[] {
  if (Array.isArray(value)) value.forEach((item) => collect(item, key, found));
  else if (value && typeof value === "object") {
    for (const [k, v] of Object.entries(value)) {
      if (k === key && typeof v === "string") found.push(v);
      else collect(v, key, found);
    }
  }
  return found;
}

function knownRoutes(): Set<string> {
  return new Set([
    ...getAllPages().map((page) => page.path),
    "/articles/",
    "/feed/",
    "/sitemap.xml",
    ...getBundledSummaries().map((article) => `/articles/${article.slug}/`),
    ...getStores().map((store) => `/store/${store.slug}/`),
  ]);
}

function isPublicFile(urlPath: string): boolean {
  const file = path.join(PUBLIC_DIR, decodeURIComponent(urlPath));
  return file.startsWith(PUBLIC_DIR) && fs.existsSync(file) && fs.statSync(file).isFile();
}

// Every HTML fragment rendered on the site: page sections plus article bodies
function contentHtml(): string[] {
  const articles = getBundledSummaries().map((summary) => getBundledArticle(summary.slug)?.html ?? "");
  return [...collect(getAllPages(), "html"), ...articles];
}

describe("page registry", () => {
  const pages = getAllPages();

  test("paths are unique and wrapped in slashes", () => {
    const paths = pages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    paths.forEach((p) => expect(p).toMatch(/^\/([a-z0-9-]+\/)*$/));
  });

  test("every page has SEO title, description and at least one section", () => {
    pages.forEach((page) => {
      expect(page.seo.title, page.path).not.toBe("");
      expect(page.seo.description, page.path).not.toBe("");
      expect(page.sections.length, page.path).toBeGreaterThan(0);
    });
  });

  test("local images referenced by pages exist in /public", () => {
    const missing = collect(pages, "src")
      .concat(collect(pages, "icon"))
      .filter((src) => src.startsWith("/") && !fs.existsSync(path.join(PUBLIC_DIR, src)));
    expect(missing).toEqual([]);
  });

  test("internal links in pages and navigation point to real routes", () => {
    const routes = knownRoutes();
    const hrefs = [...collect(pages, "href"), ...collect(siteConfig, "href")];
    const broken = hrefs
      .filter((href) => href.startsWith("/") && !href.startsWith("//"))
      .map((href) => href.split(/[?#]/)[0])
      .filter((href) => !routes.has(href) && !fs.existsSync(path.join(PUBLIC_DIR, href)));
    expect([...new Set(broken)]).toEqual([]);
  });

  test("links to the site's own pages and files are root-relative", () => {
    const absolute = /href="https?:\/\/(www\.)?tintacar\.com\.au/;
    expect(contentHtml().filter((html) => absolute.test(html))).toEqual([]);
  });

  // Files under public/wp-content keep their old WordPress URLs working
  test("files linked from page and article content are hosted", () => {
    const missing = contentHtml()
      .flatMap((html) => [...html.matchAll(/href="(\/[^"#?]+\.[a-z0-9]{2,5})"/gi)].map((m) => m[1]))
      .filter((href) => !isPublicFile(href));
    expect([...new Set(missing)]).toEqual([]);
  });
});

describe("articles", () => {
  const summaries = getBundledSummaries();

  test("every listed article has a valid content file", () => {
    expect(summaries.length).toBeGreaterThan(0);
    summaries.forEach((summary) => expect(getBundledArticle(summary.slug), summary.slug).not.toBeNull());
  });

  test("groups split the full list", async () => {
    expect((await getArticlesByGroup("car")).length + (await getArticlesByGroup("home")).length).toBe(summaries.length);
  });

  test("article bodies only reference local images that exist", () => {
    const missing = summaries.flatMap((summary) => {
      const html = getBundledArticle(summary.slug)?.html ?? "";
      return [...html.matchAll(/src="(\/[^"]+)"/g)].map((m) => m[1]).filter((src) => !fs.existsSync(path.join(PUBLIC_DIR, src)));
    });
    expect(missing).toEqual([]);
  });

  test("every article category has a name and the live archive page count", async () => {
    const categories = await getArticleCategories();
    const unnamed = summaries.flatMap((article) => article.categories).filter((slug) => !categories.some((category) => category.slug === slug));
    expect(unnamed).toEqual([]);
    expect(categories).toHaveLength(13);
    expect((await getArticleCategory("home-window-tinting"))?.count).toBe(132);
    expect(await categoryPageCount("home-window-tinting")).toBe(14);
    expect(await categoryPageCount("car-wraps")).toBe(1);
    expect(summaries).toHaveLength(234);
  });

  test("rejects unsafe slugs", async () => {
    expect(await getArticle("../stores")).toBeNull();
    expect(await getArticle("not-a-real-article")).toBeNull();
  });
});

describe("stores", () => {
  const stores = getStores();

  test("stores have unique slugs and Spark IDs, an inbox, a state and coordinates", () => {
    const slugs = stores.map((store) => store.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    const sparkIds = stores.map((store) => store.sparkId);
    expect(new Set(sparkIds).size).toBe(sparkIds.length);
    stores.forEach((store) => expect(store.email, store.slug).toMatch(/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i));
    stores.forEach((store) => {
      expect(store.address.state, store.slug).toMatch(/^(NSW|VIC|QLD|WA|SA|TAS|ACT|NT)$/);
      expect(typeof store.lat, store.slug).toBe("number");
      expect(typeof store.lng, store.slug).toBe("number");
    });
  });

  test("helpers build address and map links", () => {
    const store = getStoreBySlug("milton");
    expect(store).toBeDefined();
    if (!store) return;
    expect(formatAddress(store)).toBe("6 Heussler Terrace, Milton, QLD 4064");
    expect(mapEmbedUrl(store)).toContain("output=embed");
    expect(directionsUrl(store)).toContain("destination=");
    expect(getStoreBySlug("nowhere")).toBeUndefined();
  });

  test("store reviews belong to real stores and show one to three five-star reviews", () => {
    const slugs = storeReviewSlugs();
    expect(slugs.length).toBeGreaterThan(0);
    for (const slug of slugs) {
      expect(getStoreBySlug(slug), slug).toBeDefined();
      const entry = getStoreReviews(slug);
      expect(entry?.reviews.length, slug).toBeGreaterThan(0);
      expect(entry?.reviews.length, slug).toBeLessThanOrEqual(3);
      expect(entry?.reviews.every((review) => review.rating === 5 && review.text.trim() && /^[A-Z][a-z]+ \d{4}$/.test(review.date ?? "")), slug).toBe(true);
      expect(entry?.writeReviewUrl, slug).toMatch(/^https:\/\/search\.google\.com\/local\/writereview\?placeid=\w/);
    }
    expect(getStoreReviews("nowhere")).toBeUndefined();
  });
});

describe("indexing", () => {
  test("only the live domain is indexable", async () => {
    const rules = (await nextConfig.headers?.()) ?? [];
    const noindex = rules.filter((rule) => rule.headers.some((h) => h.key === "X-Robots-Tag"));
    expect(noindex).toHaveLength(1);
    // Next.js anchors host patterns as ^value$
    const live = new RegExp(`^${noindex[0].missing?.[0]?.value}$`);
    expect(["tintacar.com.au", "www.tintacar.com.au"].every((host) => live.test(host))).toBe(true);
    expect(["tintacar.vercel.app", "tintacar-git-main.vercel.app", "tintacar.com.au.example.com", "localhost"].some((host) => live.test(host))).toBe(false);
  });
});

describe("redirects", () => {
  const redirects = loadRedirects();

  test("sources are unique and never shadow a real page or file", () => {
    const routes = knownRoutes();
    const sources = redirects.map((r) => r.source);
    expect(new Set(sources).size).toBe(sources.length);
    const literal = sources.map((s) => s.replace(/\\(.)/g, "$1"));
    expect(literal.filter((s) => routes.has(s) || isPublicFile(s))).toEqual([]);
  });

  test("every redirect answers 301, as the live site does", async () => {
    const all = (await nextConfig.redirects?.()) ?? [];
    expect(all.length).toBeGreaterThan(redirects.length);
    all.forEach((r) => expect("statusCode" in r ? r.statusCode : undefined, r.source).toBe(301));
  });

  test("internal destinations point to real routes or hosted files", () => {
    const routes = knownRoutes();
    const missing = redirects
      .map((r) => r.destination)
      .filter((d) => d.startsWith("/") && !routes.has(d.split("?")[0]) && !isPublicFile(d));
    expect([...new Set(missing)]).toEqual([]);
  });

  // Every PDF in the WordPress media library and every image on live pages, at its old address
  test("old WordPress media URLs load or redirect to a hosted file", () => {
    const destinations = new Map(redirects.map((r) => [r.source, r.destination]));
    const broken = oldMediaUrls.filter((url) => !isPublicFile(url) && !isPublicFile(destinations.get(url) ?? ""));
    expect(broken).toEqual([]);
  });
});
