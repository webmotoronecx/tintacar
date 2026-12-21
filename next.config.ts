import type { NextConfig } from "next";
import { withBotId } from "botid/next/config";
import { loadRedirects } from "./config/redirects";
import { siteConfig } from "./config/site.config";

// Only the live domain may be indexed; vercel.app and preview hosts answer with noindex
const LIVE_HOST = `(www\\.)?${new URL(siteConfig.url).hostname.replace(/\./g, "\\.")}`;

const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(self)" },
];

// The instant quote is its own app (tintacar-quote-portal repo) shown at /quote through Multi-Zones rewrites: customers stay
// on this domain. QUOTE_ORIGIN is the quote's Vercel address (no trailing slash); without it /quote isn't served.
const QUOTE_ORIGIN = process.env.QUOTE_ORIGIN?.replace(/\/+$/, "");
const quoteRewrites = QUOTE_ORIGIN
  ? [
      // trailingSlash is on here, so /quote arrives as /quote/; the quote app itself has no trailing slash
      { source: "/quote/", destination: `${QUOTE_ORIGIN}/quote` },
      { source: "/quote/:path*/", destination: `${QUOTE_ORIGIN}/quote/:path*` },
      { source: "/quote/:path*", destination: `${QUOTE_ORIGIN}/quote/:path*` },
      { source: "/quote-static/:path*", destination: `${QUOTE_ORIGIN}/quote-static/:path*` },
    ]
  : [];

const nextConfig: NextConfig = {
  // Keep the same URL shape as the existing site (/page/)
  trailingSlash: true,
  poweredByHeader: false,
  // Enquiry buttons go to the quote only when it's served here (config/enquire.ts)
  env: { NEXT_PUBLIC_QUOTE_ON: QUOTE_ORIGIN ? "1" : "" },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
  async redirects() {
    return [
      // Once the instant quote is on (QUOTE_ORIGIN), old Quick Quote links with a store (Google profiles, bookmarks) open
      // the quote at that store; the quote reads ?store_id= too
      ...(QUOTE_ORIGIN
        ? [{ source: "/quick-quote/", has: [{ type: "query" as const, key: "store_id" }], destination: "/quote/", permanent: false }]
        : []),
      // Without a store: the quote (which asks for one) once it's on, else the store finder as on live
      {
        source: "/quick-quote/",
        missing: [
          { type: "query", key: "id" },
          { type: "query", key: "store_id" },
        ],
        destination: QUOTE_ORIGIN ? "/quote/" : "/contact-a-store/",
        statusCode: QUOTE_ORIGIN ? 307 : 301,
      },
      // WordPress archive URLs: page 1 lives at the category root, and author archives go to the article index
      { source: "/articles/category/:category/page/1/", destination: "/articles/category/:category/", statusCode: 301 },
      { source: "/articles/author/:author/", destination: "/articles/", statusCode: 301 },
      // Tag and paged index archives (noindex on live) have no page here, so they go to the article index too
      { source: "/articles/tag/:path+/", destination: "/articles/", statusCode: 301 },
      { source: "/articles/page/:page(\\d+)/", destination: "/articles/", statusCode: 301 },
      ...loadRedirects(),
    ];
  },
  async rewrites() {
    return {
      // WordPress search URLs (/?s=term and /page/N/?s=term) open the search page, as on live
      beforeFiles: [
        { source: "/", has: [{ type: "query", key: "s" }], destination: "/search/" },
        { source: "/page/:page(\\d+)/", has: [{ type: "query", key: "s" }], destination: "/search/?page=:page" },
        // Before the [...slug] pages, so /quote never reaches the site's own catch-all route
        ...quoteRewrites,
      ],
    };
  },
  // The search page reads article files at request time
  outputFileTracingIncludes: { "/search": ["./content/**/*.json"] },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/:path*", missing: [{ type: "host", value: LIVE_HOST }], headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
};

// BotID adds the proxy routes its invisible bot check needs (used by the Quick Quote API)
export default withBotId(nextConfig);
