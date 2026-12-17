import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { STORES_TAG } from "@/lib/store-directory";

// The franchise portal calls this after a store change, so store pages, the locator and the sitemap show it straight
// away instead of within the hour. Needs the shared secret; it only expires a cache, so a repeat is harmless.
export function POST(request: NextRequest) {
  const secret = process.env.STORES_REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(STORES_TAG, { expire: 0 });
  return Response.json({ ok: true });
}
