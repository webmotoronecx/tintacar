import { siteConfig } from "@/config/site.config";
import { siteChrome } from "@/lib/site-chrome";

// Built once per deploy: it only changes when site.config.ts does
export const dynamic = "force-static";

// Read by the instant quote (its own app at /quote) so its header and footer follow this site's menus
export function GET() {
  return Response.json(siteChrome(siteConfig), {
    headers: { "Cache-Control": "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400" },
  });
}
