import { siteConfig } from "@/config/site.config";
import { getArticle, getArticleSummaries } from "./articles";
import { getAllPages } from "./pages";
import { stripHtml } from "./utils";

export type SearchResult = {
  title: string;
  href: string;
  excerpt: string;
  kind: "Page" | "Article";
  date?: string;
};

type IndexEntry = SearchResult & { titleText: string; bodyText: string };

export const MAX_QUERY_LENGTH = 100;

// Section keys that hold visible copy; the rest are links, image paths and style options
const TEXT_KEYS = new Set([
  "title", "subtitle", "eyebrow", "text", "html", "htmlColumns", "intro", "label", "quote", "question", "answer",
  "caption", "description", "tagline", "notes", "lines", "bullets", "closing", "listTitle", "rowHeader",
  "paymentText", "formTitle", "storeTitle", "videoTitle", "buttonLabel", "heading", "body", "content",
]);

function textOf(value: unknown): string[] {
  if (typeof value === "string") return [stripHtml(value)];
  if (Array.isArray(value)) return value.flatMap(textOf);
  return value && typeof value === "object" ? sectionText(value) : [];
}

function sectionText(value: unknown): string[] {
  if (Array.isArray(value)) return value.flatMap(sectionText);
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).flatMap(([key, child]) => (TEXT_KEYS.has(key) ? textOf(child) : sectionText(child)));
}

const SITE_SUFFIX = ` - ${siteConfig.name}`;
const pageTitle = (seoTitle: string) => (seoTitle.endsWith(SITE_SUFFIX) ? seoTitle.slice(0, -SITE_SUFFIX.length) : seoTitle);

let index: IndexEntry[] | null = null;

// Built once per server instance from the same content the pages render
function getIndex(): IndexEntry[] {
  if (index) return index;
  const pages = getAllPages()
    .filter((page) => !page.excludeFromSitemap)
    .map((page): IndexEntry => {
      const title = pageTitle(page.seo.title);
      return {
        title,
        href: page.path,
        excerpt: page.seo.description,
        kind: "Page",
        titleText: title.toLowerCase(),
        bodyText: [page.seo.description, ...sectionText(page.sections)].join(" ").toLowerCase(),
      };
    });
  const articles = getArticleSummaries().map((summary): IndexEntry => ({
    title: summary.title,
    href: `/articles/${summary.slug}/`,
    excerpt: summary.excerpt,
    kind: "Article",
    date: summary.date,
    titleText: summary.title.toLowerCase(),
    bodyText: `${summary.excerpt} ${stripHtml(getArticle(summary.slug)?.html ?? "")}`.toLowerCase(),
  }));
  index = [...pages, ...articles];
  return index;
}

// Every word must appear; title matches rank first, like WordPress search
function score(entry: IndexEntry, phrase: string, words: string[]): number {
  if (!words.every((word) => entry.titleText.includes(word) || entry.bodyText.includes(word))) return 0;
  const titleWords = words.filter((word) => entry.titleText.includes(word)).length;
  return (
    1 +
    (entry.titleText.includes(phrase) ? 100 : 0) +
    (titleWords === words.length ? 50 : 0) +
    titleWords * 10 +
    (entry.bodyText.includes(phrase) ? 5 : 0)
  );
}

export function searchSite(query: string): SearchResult[] {
  const phrase = query.toLowerCase().replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
  const words = [...new Set(phrase.split(" ").filter(Boolean))];
  if (words.length === 0) return [];

  return getIndex()
    .map((entry) => ({ entry, rank: score(entry, phrase, words) }))
    .filter(({ rank }) => rank > 0)
    // Ties: pages first (no date), then the newest articles
    .sort((a, b) => b.rank - a.rank || (b.entry.date ?? "9999").localeCompare(a.entry.date ?? "9999"))
    .map(({ entry: { title, href, excerpt, kind, date } }) => ({ title, href, excerpt, kind, ...(date ? { date } : {}) }));
}
