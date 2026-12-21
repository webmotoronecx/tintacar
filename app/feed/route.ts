import { siteConfig } from "@/config/site.config";
import { articleCategoryNames } from "@/content/article-categories";
import { getArticleSummaries } from "@/lib/articles";

export const dynamic = "force-static";

// Same as the WordPress feed: the 10 newest articles
const FEED_SIZE = 10;

function escapeXml(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Article dates are Sydney wall-clock times, as WordPress saved them; RSS needs an RFC 822 date
function rssDate(local: string): string {
  const offset = new Intl.DateTimeFormat("en-AU", { timeZone: "Australia/Sydney", timeZoneName: "longOffset" })
    .formatToParts(new Date(`${local}Z`))
    .find((part) => part.type === "timeZoneName")
    ?.value.replace("GMT", "");
  return new Date(`${local}${offset || "Z"}`).toUTCString();
}

export async function GET(): Promise<Response> {
  const articles = [...(await getArticleSummaries())].sort((a, b) => b.date.localeCompare(a.date)).slice(0, FEED_SIZE);
  const items = articles.map((article) => {
    const url = `${siteConfig.url}/articles/${article.slug}/`;
    const categories = article.categories.map((slug) => `<category>${escapeXml(articleCategoryNames[slug] ?? slug)}</category>`).join("");
    return `<item><title>${escapeXml(article.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${rssDate(article.date)}</pubDate>${categories}<description>${escapeXml(article.excerpt)}</description></item>`;
  });
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${escapeXml(siteConfig.name)}</title><atom:link href="${siteConfig.url}/feed/" rel="self" type="application/rss+xml"/><link>${siteConfig.url}</link><description>${escapeXml(siteConfig.tagline)}</description><language>en-AU</language>${items.join("")}</channel></rss>`;
  return new Response(xml, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
