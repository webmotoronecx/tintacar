import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import { SectionRenderer } from "@/components/sections/SectionRenderer";
import { carWindowTintPage } from "@/content/pages/car/car-window-tint";

describe("section screens", () => {
  test("showOn keeps a section to phones or to desktop, split at 992px", () => {
    const html = renderToStaticMarkup(
      createElement(SectionRenderer, {
        sections: [
          { type: "heading", title: "Phones", visuallyHidden: true, showOn: "mobile" },
          { type: "heading", title: "Desktop", visuallyHidden: true, showOn: "desktop" },
          { type: "heading", title: "Both", visuallyHidden: true },
        ],
      }),
    );
    expect(html).toBe(
      '<div class="nav:hidden"><h2 class="sr-only">Phones</h2></div>' +
        '<div class="hidden nav:block"><h2 class="sr-only">Desktop</h2></div>' +
        '<h2 class="sr-only">Both</h2>',
    );
  });

  // Live shows the comparison table and sunroof bundle on desktop only, and Elite X on smaller screens only
  test("car window tint banners follow the live page", () => {
    const { sections } = carWindowTintPage;
    const banner = (href: string) => sections.findIndex((section) => section.type === "imageBanner" && section.href === href);
    const sunroof = banner("/car-window-tint/sunroof-film/");
    const table = sections.findIndex((section) => section.type === "comparisonTable");

    expect(sections[table].showOn).toBe("desktop");
    expect(sunroof).toBe(table + 1);
    expect(sections[sunroof].showOn).toBe("desktop");
    expect(sections[banner("/protection-products/elitex-graphene-surface-protection/")].showOn).toBe("mobile");
    expect(sections.filter((section) => section.type === "heroBanner")).toEqual([]);
  });
});
