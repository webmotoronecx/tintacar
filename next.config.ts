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

const nextConfig: NextConfig = {
  // Keep the same URL shape as the existing site (/page/)
  trailingSlash: true,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "i.ytimg.com" }],
  },
  async redirects() {
    return [
      // As on live: the Quick Quote page needs a store, so without one it goes to the store finder
      {
        source: "/quick-quote/",
        missing: [
          { type: "query", key: "id" },
          { type: "query", key: "store_id" },
        ],
        destination: "/contact-a-store/",
        statusCode: 301,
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
