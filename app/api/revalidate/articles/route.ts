import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { ARTICLES_TAG } from "@/lib/sanity-articles";

// Sanity's webhook calls this when an article is published, changed or deleted, so the site updates now instead of
// within the hour. "max": the next visit gets the old page while the new one renders, and the old page stays if Sanity
// can't be read. Needs the shared secret; it only marks a cache out of date, so a repeat is harmless.
export function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(ARTICLES_TAG, "max");
  return Response.json({ ok: true });
}
