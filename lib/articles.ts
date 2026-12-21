import { z } from "zod";
import { articleCategoryNames } from "@/content/article-categories";
import type { Article, ArticleGroup, ArticleSummary } from "@/types/content";
import { readContentFile } from "./content-file";
import { fetchSanityArticles } from "./sanity-articles";
import { articleSchema, articleSummarySchema } from "./schemas";

const SLUG_PATTERN = /^[a-z0-9-]+$/;

let bundled: ArticleSummary[] | null = null;

// Articles copied from WordPress (/content/articles)
export function getBundledSummaries(): ArticleSummary[] {
  if (!bundled) {
    bundled = readContentFile("articles.json", z.array(articleSummarySchema)) ?? [];
  }
  return bundled;
}

const toSummary = ({ slug, title, excerpt, date, group, categories, image }: Article): ArticleSummary => ({
  slug, title, excerpt, date, group, categories, ...(image ? { image } : {}),
});

// Every article: the copied ones plus those written in Sanity, where a Sanity article replaces a copied one with its slug
export async function getArticleSummaries(): Promise<ArticleSummary[]> {
  const sanity = (await fetchSanityArticles()) ?? [];
  if (sanity.length === 0) return getBundledSummaries();
  const replaced = new Set(sanity.map((article) => article.slug));
  return [...sanity.map(toSummary), ...getBundledSummaries().filter((article) => !replaced.has(article.slug))];
}

export async function getArticlesByGroup(group: ArticleGroup): Promise<ArticleSummary[]> {
  return (await getArticleSummaries()).filter((article) => article.group === group);
}

export const ARTICLES_PER_PAGE = 10;

export type ArticleCategory = { slug: string; name: string; count: number };

// Categories that have articles, named as on live
export async function getArticleCategories(): Promise<ArticleCategory[]> {
  const counts = new Map<string, number>();
  (await getArticleSummaries()).forEach((article) => article.categories.forEach((slug) => counts.set(slug, (counts.get(slug) ?? 0) + 1)));
  return [...counts].map(([slug, count]) => ({ slug, name: articleCategoryNames[slug] ?? slug, count })).sort((a, b) => a.name.localeCompare(b.name));
}

export async function getArticleCategory(slug: string): Promise<ArticleCategory | undefined> {
  return (await getArticleCategories()).find((category) => category.slug === slug);
}

// Newest first, like the WordPress category archive
export async function getArticlesByCategory(slug: string): Promise<ArticleSummary[]> {
  return (await getArticleSummaries())
    .filter((article) => article.categories.includes(slug))
    .sort((a, b) => b.date.localeCompare(a.date));
}

export async function categoryPageCount(slug: string): Promise<number> {
  return Math.max(1, Math.ceil((await getArticlesByCategory(slug)).length / ARTICLES_PER_PAGE));
}

export function getBundledArticle(slug: string): Article | null {
  return SLUG_PATTERN.test(slug) ? readContentFile(`articles/${slug}.json`, articleSchema) : null;
}

export async function getArticle(slug: string): Promise<Article | null> {
  if (!SLUG_PATTERN.test(slug)) return null;
  const fromSanity = (await fetchSanityArticles())?.find((article) => article.slug === slug);
  return fromSanity ?? getBundledArticle(slug);
}
