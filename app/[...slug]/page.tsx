import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPages, getPageByPath, pageCrumbs, pageMetadata, pathToSegments } from "@/lib/pages";
import { pageJsonLd } from "@/lib/structured-data";

type PageProps = {
  params: Promise<{ slug: string[] }>;
};

// Only paths defined in /content/pages are generated
export const dynamicParams = false;

export function generateStaticParams() {
  return getAllPages()
    .filter((page) => page.path !== "/")
    .map((page) => ({ slug: pathToSegments(page.path) }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const page = getPageByPath(slug.join("/"));
  return page ? pageMetadata(page) : {};
}

export default async function ContentPage({ params }: PageProps) {
  const { slug } = await params;
  const page = getPageByPath(slug.join("/"));
  if (!page) notFound();

  return (
    <>
      <JsonLd data={pageJsonLd(page.path, page.seo, pageCrumbs(page))} />
      <SectionRenderer sections={page.sections} />
    </>
  );
}
