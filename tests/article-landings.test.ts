import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, test } from "vitest";
import ArticlePage from "@/app/articles/[slug]/page";

const renderArticle = async (slug: string) => renderToStaticMarkup(await ArticlePage({ params: Promise.resolve({ slug }) }));

// Live shows Afterpay and Zip Pay as full-width landing pages rather than in the article template
describe("article landing pages", () => {
  test("Afterpay has its banner, icon band, two columns and app buttons", async () => {
    const html = await renderArticle("afterpay");

    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html).toMatch(/<h1[^>]*>.*Pay better.*with Afterpay\.<\/h1>/);
    expect(html).toContain("bg-navy");
    expect(html).toMatch(/<h2[^>]*>What do you need to get started\?<\/h2>.*<h2[^>]*>How it works\.<\/h2>/);
    expect(html).toContain('alt="Download the Afterpay app on the App Store"');
    expect(html).toContain('alt="Get the Afterpay app on Google Play"');
  });

  test("Zip Pay has its banner and Zip's landing widget", async () => {
    const html = await renderArticle("zip-pay");

    expect(html).not.toContain('aria-label="Breadcrumb"');
    expect(html).toContain('<h1 class="sr-only">Zip Pay</h1>');
    expect(html).toContain('zm-asset="landingpage"');
  });

  test("other articles keep the article template", async () => {
    expect(await renderArticle("window-tint-care")).toContain('aria-label="Breadcrumb"');
  });
});
