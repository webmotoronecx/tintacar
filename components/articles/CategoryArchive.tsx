import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArticleList, Pagination } from "@/components/articles/ArticleList";
import { JsonLd } from "@/components/seo/JsonLd";
import { Section } from "@/components/ui/Section";
import { siteConfig } from "@/config/site.config";
import { ARTICLES_PER_PAGE, categoryPageCount, getArticleCategory, getArticlesByCategory } from "@/lib/articles";
import { pageJsonLd } from "@/lib/structured-data";
import type { Seo } from "@/types/content";

export const categoryPath = (slug: string, page = 1) => `/articles/category/${slug}/${page > 1 ? `page/${page}/` : ""}`;

const categorySeo = (name: string, page: number): Seo => ({
  title: `${name} - ${siteConfig.name}${page > 1 ? ` - ${page}` : ""}`,
  description: `${name} articles from ${siteConfig.name}.`,
});

// Same title and robots as the live archive (noindex; later pages also nofollow)
export async function categoryMetadata(slug: string, page: number): Promise<Metadata> {
  const category = await getArticleCategory(slug);
  if (!category) return {};
  const seo = categorySeo(category.name, page);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: categoryPath(slug, page) },
    robots: { index: false, follow: page === 1 },
  };
}

// One page of a category archive, newest first
export async function CategoryArchive({ slug, page }: { slug: string; page: number }) {
  const category = await getArticleCategory(slug);
  const pageCount = await categoryPageCount(slug);
  if (!category || !Number.isInteger(page) || page < 1 || page > pageCount) notFound();
  const articles = (await getArticlesByCategory(slug)).slice((page - 1) * ARTICLES_PER_PAGE, page * ARTICLES_PER_PAGE);

  return (
    <Section spacing="md">
      <JsonLd data={pageJsonLd(categoryPath(slug, page), categorySeo(category.name, page), [{ name: category.name }], "CollectionPage")} />
      <h1 className="mb-8 text-[28px] font-bold leading-tight text-heading md:text-[32px]">{category.name}</h1>
      <ArticleList articles={articles} />
      <Pagination page={page} pageCount={pageCount} hrefFor={(n) => categoryPath(slug, n)} />
    </Section>
  );
}
