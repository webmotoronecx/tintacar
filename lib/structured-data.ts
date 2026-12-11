import { siteConfig } from "@/config/site.config";

/** One breadcrumb step; the current page goes last and needs no path */
export type Crumb = { name: string; path?: string };

const absolute = (path: string) => new URL(path, siteConfig.url).href;
const ORGANIZATION_ID = `${siteConfig.url}/#organization`;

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
        "@id": `${siteConfig.url}/#website`,
        url: absolute("/"),
        name: siteConfig.name,
        description: siteConfig.tagline,
        inLanguage: "en-AU",
        publisher: { "@id": ORGANIZATION_ID },
      },
    ],
  };
}

// Home comes first; the last crumb is the current page, so it carries no link
export function breadcrumbJsonLd(crumbs: Crumb[]) {
  const items: Crumb[] = [{ name: "Home", path: "/" }, ...crumbs];
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((crumb, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: crumb.name,
      ...(crumb.path && index < items.length - 1 ? { item: absolute(crumb.path) } : {}),
    })),
  };
}
