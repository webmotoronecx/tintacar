import { getBundledArticle, getBundledSummaries } from "./articles";
import { getAllPages } from "./pages";
import { fetchSanityArticles } from "./sanity-articles";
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

const articleEntry = (article: { slug: string; title: string; excerpt: string; date: string; html: string }): IndexEntry => ({
  title: article.title,
  href: `/articles/${article.slug}/`,
  excerpt: article.excerpt,
  kind: "Article",
  date: article.date,
  titleText: article.title.toLowerCase(),
  bodyText: `${article.excerpt} ${stripHtml(article.html)}`.toLowerCase(),
});

let index: IndexEntry[] | null = null;

// Pages and the articles copied from WordPress, built once per server instance from the same content the pages render
function getStaticIndex(): IndexEntry[] {
  if (index) return index;
  const pages = getAllPages()
    .filter((page) => !page.excludeFromSitemap)
    .map((page): IndexEntry => ({
      title: page.title,
      href: page.path,
      excerpt: page.seo.description,
      kind: "Page",
      titleText: page.title.toLowerCase(),
      bodyText: [page.seo.description, ...sectionText(page.sections)].join(" ").toLowerCase(),
    }));
  const articles = getBundledSummaries().map((summary) => articleEntry({ ...summary, html: getBundledArticle(summary.slug)?.html ?? "" }));
  index = [...pages, ...articles];
  return index;
}

// Sanity articles come from the cached fetch on each search, so new ones show up without a restart. Search isn't cached,
// so while Sanity can't be read it searches the copied articles rather than failing.
async function getIndex(): Promise<IndexEntry[]> {
  const sanity = (await fetchSanityArticles().catch((error: unknown) => {
    console.warn(error instanceof Error ? error.message : error);
    return null;
  })) ?? [];
  const replaced = new Set(sanity.map((article) => `/articles/${article.slug}/`));
  return [...getStaticIndex().filter((entry) => !replaced.has(entry.href)), ...sanity.map(articleEntry)];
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

export async function searchSite(query: string): Promise<SearchResult[]> {
  const phrase = query.toLowerCase().replace(/\s+/g, " ").trim().slice(0, MAX_QUERY_LENGTH);
  const words = [...new Set(phrase.split(" ").filter(Boolean))];
  if (words.length === 0) return [];

  return (await getIndex())
    .map((entry) => ({ entry, rank: score(entry, phrase, words) }))
    .filter(({ rank }) => rank > 0)
    // Ties: pages first (no date), then the newest articles
    .sort((a, b) => b.rank - a.rank || (b.entry.date ?? "9999").localeCompare(a.entry.date ?? "9999"))
    .map(({ entry: { title, href, excerpt, kind, date } }) => ({ title, href, excerpt, kind, ...(date ? { date } : {}) }));
}
