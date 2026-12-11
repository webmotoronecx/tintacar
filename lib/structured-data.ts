import { siteConfig } from "@/config/site.config";
import type { Seo } from "@/types/content";

/** One breadcrumb step; the current page goes last and needs no path */
export type Crumb = { name: string; path?: string };

const absolute = (path: string) => new URL(path, siteConfig.url).href;
const ORGANIZATION_ID = `${siteConfig.url}/#organization`;
const WEBSITE_ID = `${siteConfig.url}/#website`;

// Sitewide Organization and WebSite nodes, as the WordPress SEO plugin printed on every page
export function siteJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": ORGANIZATION_ID,
        name: siteConfig.name,
        description: siteConfig.tagline,
        url: absolute("/"),
        telephone: siteConfig.phone.display,
        logo: { "@type": "ImageObject", url: absolute(siteConfig.logo.src) },
        sameAs: siteConfig.sameAs ?? siteConfig.socials.map((social) => social.href),
      },
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        url: absolute("/"),
        name: siteConfig.name,
        description: siteConfig.tagline,
        inLanguage: "en-AU",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

// The page named after its <title>, linked to the site and its breadcrumbs, as WordPress printed on every page.
// Home comes first in the trail; the last crumb is the current page, so it carries no link.
export function pageJsonLd(path: string, seo: Seo, crumbs: Crumb[], type: "WebPage" | "CollectionPage" = "WebPage") {
  const url = absolute(path);
  const items: Crumb[] = [{ name: "Home", path: "/" }, ...crumbs];
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": type,
        "@id": `${url}#${type.toLowerCase()}`,
        url,
        name: seo.title,
        description: seo.description || undefined,
        inLanguage: "en-AU",
        isPartOf: { "@id": WEBSITE_ID },
        breadcrumb: { "@id": `${url}#breadcrumblist` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${url}#breadcrumblist`,
        itemListElement: items.map((crumb, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: crumb.name,
          ...(crumb.path && index < items.length - 1 ? { item: absolute(crumb.path) } : {}),
        })),
      },
    ],
  };
}
