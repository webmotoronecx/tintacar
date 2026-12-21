import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { categoryPath } from "@/components/articles/CategoryArchive";
import { QuoteCtaBox } from "@/components/articles/QuoteCtaBox";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { RichText } from "@/components/ui/RichText";
import { Section } from "@/components/ui/Section";
import { siteConfig } from "@/config/site.config";
import { articleLandings } from "@/content/article-landings";
import { getArticle, getArticleCategory, getArticleSummaries } from "@/lib/articles";
import { pageJsonLd } from "@/lib/structured-data";
import { formatDate } from "@/lib/utils";
import type { Article, Seo } from "@/types/content";

type ArticlePageProps = {
  params: Promise<{ slug: string }>;
};

// Articles published in Sanity after a deploy render on first visit; unknown slugs 404
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getArticleSummaries()).map((article) => ({ slug: article.slug }));
}

// Articles without their own SEO title or description fall back to the title and excerpt
const articleSeo = (article: Article): Seo => ({
  title: article.seo.title || `${article.title} - ${siteConfig.name}`,
  description: article.seo.description || article.excerpt,
});

export async function generateMetadata({ params }: ArticlePageProps): Promise<Metadata> {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) return {};

  const path = `/articles/${article.slug}/`;
  const seo = articleSeo(article);
  return {
    title: { absolute: seo.title },
    description: seo.description,
    alternates: { canonical: path },
    openGraph: {
      type: "article",
      url: path,
      title: article.title,
      description: seo.description,
      publishedTime: article.date,
      modifiedTime: article.modified,
      ...(article.image ? { images: [{ url: article.image.src }] } : {}),
    },
  };
}

export default async function ArticlePage({ params }: ArticlePageProps) {
  const { slug } = await params;
  const article = await getArticle(slug);
  if (!article) notFound();

  const categories = (await Promise.all(article.categories.map(getArticleCategory))).filter((category) => category !== undefined);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: article.title,
    datePublished: article.date,
    dateModified: article.modified,
    author: { "@type": "Organization", name: siteConfig.name, url: siteConfig.url },
    publisher: { "@type": "Organization", name: siteConfig.name },
    mainEntityOfPage: `${siteConfig.url}/articles/${article.slug}/`,
    ...(article.image ? { image: new URL(article.image.src, siteConfig.url).href } : {}),
  };

  const structuredData = (
    <>
      <JsonLd data={jsonLd} />
      <JsonLd data={pageJsonLd(`/articles/${article.slug}/`, articleSeo(article), [...categories.slice(0, 1).map((c) => ({ name: c.name, path: categoryPath(c.slug) })), { name: article.title }])} />
    </>
  );

  const landing = articleLandings[article.slug];
  if (landing) {
    return (
      <>
        {structuredData}
        <SectionRenderer sections={landing} />
      </>
    );
  }

  return (
    <Section spacing="md">
      {structuredData}
      <h1 className="text-[28px] font-bold leading-tight text-heading md:text-[32px]">{article.title}</h1>
      <nav aria-label="Breadcrumb" className="mt-2 text-[13px]">
        <Link href="/" className="inline-block py-1 underline hover:text-brand">
          Home
        </Link>
        <span aria-hidden="true"> &gt; </span>
        {categories[0] && (
          <>
            <Link href={categoryPath(categories[0].slug)} className="inline-block py-1 underline hover:text-brand">
              {categories[0].name}
            </Link>
            <span aria-hidden="true"> &gt; </span>
          </>
        )}
        <span aria-current="page">{article.title}</span>
      </nav>
      <p className="mt-1 text-[13px] text-muted">
        <time dateTime={article.date}>{formatDate(article.date)}</time>
        {categories.map((category, index) => (
          <span key={category.slug}>
            {index === 0 ? " · " : ", "}
            <Link href={categoryPath(category.slug)} rel="category tag" className="inline-block py-1 hover:text-brand">
              {category.name}
            </Link>
          </span>
        ))}
      </p>

      <div className="mt-8 grid gap-12 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0">
          <RichText html={article.html} className="leading-[1.8]" imageMaxWidth={840} />
        </div>
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <QuoteCtaBox primary={siteConfig.primaryCta} secondary={{ label: "Call 13TINT", href: siteConfig.phone.href }} />
        </aside>
      </div>
    </Section>
  );
}
