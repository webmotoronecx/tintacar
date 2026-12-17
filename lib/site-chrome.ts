import type { SiteConfig } from "@/types/site";

/** Bump when the shape changes in a way older readers can't handle. */
export const SITE_CHROME_VERSION = 1;

/**
 * The header and footer content other apps on tintacar.com.au draw (the instant quote at /quote).
 * Public data only: the same text and links every page already shows. Paths stay relative to the site.
 */
export function siteChrome(config: SiteConfig) {
  const { logo, announcement, phone, primaryCta, nav, footer, socials } = config;
  return {
    version: SITE_CHROME_VERSION,
    announcement: announcement.html,
    logo: {
      src: logo.src,
      footerSrc: logo.footerSrc,
      alt: logo.alt,
      width: logo.width,
      height: logo.height,
      ...(logo.mobile ? { mobile: logo.mobile } : {}),
    },
    phone: { label: phone.label, href: phone.href },
    primaryCta,
    nav,
    footer,
    socials,
  };
}

export type SiteChrome = ReturnType<typeof siteChrome>;
