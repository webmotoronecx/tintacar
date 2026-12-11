import { describe, expect, test } from "vitest";
import { JsonLd } from "@/components/seo/JsonLd";
import { getAllPages, getPageByPath, pageCrumbs } from "@/lib/pages";
import { pageJsonLd, siteJsonLd } from "@/lib/structured-data";

describe("structured data", () => {
  test("breadcrumbs start at Home, follow parent pages and leave the current page unlinked", () => {
    const page = getPageByPath("car-window-tint/ceramic-window-tint");
    expect(page).toBeDefined();
    expect(pageJsonLd(page!.path, page!.seo, pageCrumbs(page!))["@graph"][1]).toEqual({
      "@type": "BreadcrumbList",
      "@id": "https://tintacar.com.au/car-window-tint/ceramic-window-tint/#breadcrumblist",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: "https://tintacar.com.au/" },
        { "@type": "ListItem", position: 2, name: "Car Window Tint", item: "https://tintacar.com.au/car-window-tint/" },
        { "@type": "ListItem", position: 3, name: "Ceramic Window Tint" },
      ],
    });
  });

  test("home page has a WebPage named after its title and a single unlinked Home crumb, as on WordPress", () => {
    const home = getPageByPath("/");
    expect(home).toBeDefined();
    expect(pageJsonLd(home!.path, home!.seo, pageCrumbs(home!))["@graph"]).toEqual([
      {
        "@type": "WebPage",
        "@id": "https://tintacar.com.au/#webpage",
        url: "https://tintacar.com.au/",
        name: home!.seo.title,
        description: home!.seo.description,
        inLanguage: "en-AU",
        isPartOf: { "@id": "https://tintacar.com.au/#website" },
        breadcrumb: { "@id": "https://tintacar.com.au/#breadcrumblist" },
      },
      {
        "@type": "BreadcrumbList",
        "@id": "https://tintacar.com.au/#breadcrumblist",
        itemListElement: [{ "@type": "ListItem", position: 1, name: "Home" }],
      },
    ]);
  });

  test("category archives are a CollectionPage, as on WordPress", () => {
    const seo = { title: "Privacy Window Film - Tint a Car", description: "" };
    expect(pageJsonLd("/articles/category/privacy-window-film/", seo, [{ name: "Privacy Window Film" }], "CollectionPage")["@graph"][0]).toEqual({
      "@type": "CollectionPage",
      "@id": "https://tintacar.com.au/articles/category/privacy-window-film/#collectionpage",
      url: "https://tintacar.com.au/articles/category/privacy-window-film/",
      name: "Privacy Window Film - Tint a Car",
      inLanguage: "en-AU",
      isPartOf: { "@id": "https://tintacar.com.au/#website" },
      breadcrumb: { "@id": "https://tintacar.com.au/articles/category/privacy-window-film/#breadcrumblist" },
    });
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
