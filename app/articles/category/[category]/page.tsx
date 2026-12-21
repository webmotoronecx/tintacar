import type { Metadata } from "next";
import { CategoryArchive, categoryMetadata } from "@/components/articles/CategoryArchive";
import { getArticleCategories } from "@/lib/articles";

type CategoryPageProps = {
  params: Promise<{ category: string }>;
};

// Sanity articles can add a category page after a deploy; CategoryArchive 404s anything unknown
export const dynamicParams = true;

export async function generateStaticParams() {
  return (await getArticleCategories()).map((category) => ({ category: category.slug }));
}

export async function generateMetadata({ params }: CategoryPageProps): Promise<Metadata> {
  const { category } = await params;
  return categoryMetadata(category, 1);
}

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { category } = await params;
  return <CategoryArchive slug={category} page={1} />;
}
