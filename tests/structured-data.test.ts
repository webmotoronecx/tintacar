import { describe, expect, test } from "vitest";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPages, getPageByPath, pageCrumbs } from "@/lib/pages";
import { breadcrumbJsonLd, siteJsonLd } from "@/lib/structured-data";

describe("structured data", () => {
  test("breadcrumbs start at Home, follow parent pages and leave the current page unlinked", () => {
    const page = getPageByPath("car-window-tint/ceramic-window-tint");
    expect(page).toBeDefined();
    expect(breadcrumbJsonLd(pageCrumbs(page!)).itemListElement).toEqual([
      { "@type": "ListItem", position: 1, name: "Home", item: "https://tintacar.com.au/" },
      { "@type": "ListItem", position: 2, name: "Car Window Tint", item: "https://tintacar.com.au/car-window-tint/" },
      { "@type": "ListItem", position: 3, name: "Ceramic Window Tint" },
    ]);
  });

  test("organization and website nodes are linked, as on WordPress", () => {
    expect(siteJsonLd()["@graph"]).toMatchObject([
      { "@type": "Organization", "@id": "https://tintacar.com.au/#organization", name: "Tint a Car", url: "https://tintacar.com.au/" },
      { "@type": "WebSite", url: "https://tintacar.com.au/", publisher: { "@id": "https://tintacar.com.au/#organization" } },
    ]);
  });

  test("every page has a name for its breadcrumb", () => {
    expect(getAllPages().filter((page) => !page.title.trim())).toEqual([]);
  });

  test("script content cannot close its own tag", () => {
    const html: string = JsonLd({ data: { name: "</script><script>alert(1)</script>" } }).props.dangerouslySetInnerHTML.__html;
    expect(html).not.toContain("</script>");
    expect(JSON.parse(html).name).toBe("</script><script>alert(1)</script>");
  });
});
