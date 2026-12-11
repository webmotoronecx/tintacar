import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { JsonLd } from "@/components/seo/JsonLd";
import { getPageByPath, pageCrumbs, pageMetadata } from "@/lib/pages";
import { pageJsonLd } from "@/lib/structured-data";

export function generateMetadata(): Metadata {
  const page = getPageByPath("/");
  return page ? pageMetadata(page) : {};
}

export default function HomePage() {
  const page = getPageByPath("/");
  if (!page) notFound();

  return (
    <>
      <JsonLd data={pageJsonLd(page.path, page.seo, pageCrumbs(page))} />
      <SectionRenderer sections={page.sections} />
    </>
  );
}
