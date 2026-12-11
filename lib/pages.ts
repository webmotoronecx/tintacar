import type { Metadata } from "next";
import { allPages } from "@/content/pages";
import type { Crumb } from "@/lib/structured-data";
import type { PageData } from "@/types/sections";

// Page repository over the typed content files in /content/pages
export function getAllPages(): PageData[] {
  return allPages;
}

export function getPageByPath(path: string): PageData | undefined {
  const normalised = `/${path.replace(/^\/+|\/+$/g, "")}/`.replace(/^\/\/$/, "/");
  return allPages.find((page) => page.path === normalised);
}

export function pathToSegments(path: string): string[] {
  return path.split("/").filter(Boolean);
}

// Parent pages then the page itself, e.g. Car Window Tint > Ceramic Window Tint
export function pageCrumbs(page: PageData): Crumb[] {
  const segments = pathToSegments(page.path);
  return segments.flatMap((_, index) => {
    const crumbPage = getPageByPath(segments.slice(0, index + 1).join("/"));
    return crumbPage ? [{ name: crumbPage.title, path: crumbPage.path }] : [];
  });
}

export function pageMetadata(page: PageData): Metadata {
  return {
    title: { absolute: page.seo.title },
    description: page.seo.description,
    alternates: { canonical: page.path },
    openGraph: {
      title: page.seo.title,
      description: page.seo.description,
      url: page.path,
      ...(page.seo.image ? { images: [{ url: page.seo.image }] } : {}),
    },
  };
}
