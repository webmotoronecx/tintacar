import { describe, expect, test } from "vitest";
import { GET } from "@/app/api/site-chrome/route";
import { siteConfig } from "@/config/site.config";
import { SITE_CHROME_VERSION, siteChrome } from "@/lib/site-chrome";

describe("site chrome for the quote", () => {
  test("carries the header and footer content from site.config", () => {
    const chrome = siteChrome(siteConfig);
    expect(chrome.version).toBe(SITE_CHROME_VERSION);
    expect(chrome.nav).toEqual(siteConfig.nav);
    expect(chrome.footer).toEqual(siteConfig.footer);
    expect(chrome.socials).toEqual(siteConfig.socials);
    expect(chrome.phone).toEqual({ label: siteConfig.phone.label, href: siteConfig.phone.href });
    expect(chrome.primaryCta).toEqual(siteConfig.primaryCta);
    expect(chrome.announcement).toBe(siteConfig.announcement.html);
  });

  test("leaves out settings that aren't header or footer content", () => {
    const keys = Object.keys(siteChrome(siteConfig));
    for (const hidden of ["analytics", "verification", "sameAs", "description", "quoteCta"]) expect(keys).not.toContain(hidden);
  });

  test("the route answers with JSON the quote can cache", async () => {
    const res = GET();
    expect(res.headers.get("content-type")).toContain("application/json");
    expect(res.headers.get("cache-control")).toContain("s-maxage=3600");
    expect(await res.json()).toEqual(siteChrome(siteConfig));
  });
});
