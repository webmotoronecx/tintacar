import { describe, expect, test } from "vitest";
import { GET } from "@/app/feed/route";

describe("RSS feed", () => {
  test("lists the 10 newest articles with the same publish times as the WordPress feed", async () => {
    const response = await GET();
    expect(response.headers.get("content-type")).toBe("application/rss+xml; charset=utf-8");

    const xml = await response.text();
    expect(xml.match(/<item>/g)).toHaveLength(10);
    // Sydney times in winter (AEST) and summer (AEDT), as the live feed shows them in GMT
    expect(xml).toContain(
      "<link>https://tintacar.com.au/articles/electric-car-window-tinting/</link><guid>https://tintacar.com.au/articles/electric-car-window-tinting/</guid><pubDate>Fri, 19 Jun 2026 06:46:44 GMT</pubDate>",
    );
    expect(xml).toContain("<pubDate>Mon, 12 Jan 2026 04:46:13 GMT</pubDate>");
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;)/);
  });
});
