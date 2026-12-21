import { escapeHTML, toHTML, uriLooksSafe } from "@portabletext/to-html";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { z } from "zod";
import type { Article } from "@/types/content";

/*
 * Articles written in Sanity Studio (studio/ folder). They sit beside the articles copied from WordPress
 * (content/articles); one with the same slug replaces the copied one. Without SANITY_PROJECT_ID the site shows only
 * the copied articles.
 */

export const ARTICLES_TAG = "articles";
const API_VERSION = "2025-02-19";
const TIMEOUT_MS = 5000;
const SLUG = /^[a-z0-9-]+$/;
// Body images: the article column is 840px wide, so the widest copy covers 2x screens
const IMAGE_WIDTHS = [640, 1080, 1680];

// shortcut: one query returns every article with its body; split into a list query and a per-article query once
// Sanity holds a few hundred articles (Next.js only caches fetch responses up to 2 MB).
// A featured image whose file was removed keeps its alt text, so it's dropped here rather than failing the article.
const QUERY = `*[_type == "article" && defined(slug.current) && !(_id in path("drafts.**"))] | order(date desc) {
  "slug": slug.current, title, excerpt, date, group, categories, seoTitle, metaDescription, _updatedAt,
  "image": select(defined(featuredImage.asset) => featuredImage{ alt, "src": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height }),
  body[]{ ..., _type == "image" => { alt, "src": asset->url, "width": asset->metadata.dimensions.width, "height": asset->metadata.dimensions.height } }
}`;

const imageSchema = z.object({
  src: z.string().url(),
  alt: z.string().nullish(),
  width: z.number().int().positive(),
  height: z.number().int().positive(),
});

const sanityArticleSchema = z.object({
  slug: z.string().regex(SLUG),
  title: z.string().min(1),
  excerpt: z.string().nullish(),
  date: z.string().min(1),
  group: z.enum(["car", "home"]),
  categories: z.array(z.string()).nullish(),
  seoTitle: z.string().nullish(),
  metaDescription: z.string().nullish(),
  _updatedAt: z.string(),
  image: imageSchema.nullish(),
  body: z.array(z.object({ _type: z.string() }).passthrough()).nullish(),
});
type SanityArticle = z.infer<typeof sanityArticleSchema>;

/** A UTC time from Sanity as Sydney wall-clock time, the format the WordPress articles use (2024-10-16T16:21:39) */
export function toSydneyTime(iso: string): string {
  const parts = new Intl.DateTimeFormat("en-AU", {
    timeZone: "Australia/Sydney", hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
  }).formatToParts(new Date(iso));
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((p) => p.type === type)?.value ?? "00";
  return `${part("year")}-${part("month")}-${part("day")}T${part("hour")}:${part("minute")}:${part("second")}`;
}

function bodyImage(value: unknown): string {
  const image = imageSchema.safeParse(value);
  if (!image.success) return "";
  const { src, alt, width, height } = image.data;
  const url = (w: number) => escapeHTML(`${src}?w=${w}&fit=max&auto=format`);
  const srcset = IMAGE_WIDTHS.map((w) => `${url(w)} ${w}w`).join(", ");
  return `<img src="${url(IMAGE_WIDTHS[1])}" srcset="${srcset}" sizes="(min-width: 840px) 840px, 100vw" width="${width}" height="${height}" alt="${escapeHTML(alt ?? "")}" loading="lazy" decoding="async">`;
}

/** Portable Text from the Studio as the same kind of HTML the copied articles hold. Text and links are escaped. */
export function bodyToHtml(body: SanityArticle["body"]): string {
  return toHTML(body ?? [], {
    components: {
      types: { image: ({ value }) => bodyImage(value) },
      marks: {
        link: ({ children, value }) => {
          const href = typeof value?.href === "string" ? value.href : "";
          if (!uriLooksSafe(href)) return children;
          const external = /^https?:\/\//.test(href);
          return `<a href="${escapeHTML(href)}"${external ? ' target="_blank" rel="noopener noreferrer"' : ""}>${children}</a>`;
        },
      },
    },
    onMissingComponent: false,
  });
}

export function toArticle(doc: SanityArticle): Article {
  return {
    slug: doc.slug,
    title: doc.title,
    excerpt: doc.excerpt ?? "",
    date: toSydneyTime(doc.date),
    group: doc.group,
    categories: doc.categories ?? [],
    ...(doc.image ? { image: { src: doc.image.src, alt: doc.image.alt ?? "", width: doc.image.width, height: doc.image.height } } : {}),
    modified: toSydneyTime(doc._updatedAt),
    seo: { title: doc.seoTitle ?? "", description: doc.metaDescription ?? "" },
    html: bodyToHtml(doc.body),
  };
}

// Set when Sanity fails during a build, so the rest of the build doesn't wait on it again for every page
let unreadableDuringBuild = false;
const isBuild = () => process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD;

/** Published Studio articles, newest first, or null when Sanity isn't set up. Cached for an hour and refreshed at once
 *  when Sanity's webhook calls POST /api/revalidate/articles/. Throws when Sanity can't be read, except during a build. */
export async function fetchSanityArticles(): Promise<Article[] | null> {
  const projectId = process.env.SANITY_PROJECT_ID;
  if (!projectId || (unreadableDuringBuild && isBuild())) return null;
  const dataset = process.env.SANITY_DATASET || "production";
  try {
    const url = `https://${projectId}.api.sanity.io/v${API_VERSION}/data/query/${dataset}?query=${encodeURIComponent(QUERY)}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS), next: { revalidate: 3600, tags: [ARTICLES_TAG] } });
    if (!res.ok) throw new Error(`status ${res.status}`);
    const json: unknown = await res.json();
    const result = z.object({ result: z.array(z.unknown()) }).parse(json).result;
    // One bad document (say, a missing title) is skipped rather than hiding every article
    return result.flatMap((doc) => {
      const parsed = sanityArticleSchema.safeParse(doc);
      if (!parsed.success) console.warn("[articles] skipped a Sanity article that failed validation:", parsed.error.issues[0]?.message);
      return parsed.success ? [toArticle(parsed.data)] : [];
    });
  } catch (error) {
    // On the live site the error keeps the last good pages: Next.js goes on serving them and retries. A deploy
    // shouldn't fail because Sanity is down, so a build carries on with the copied articles.
    if (!isBuild()) throw new Error("[articles] Sanity not readable", { cause: error });
    unreadableDuringBuild = true;
    console.warn("[articles] Sanity not readable, building with the copied articles only:", error instanceof Error ? error.message : "unknown");
    return null;
  }
}
