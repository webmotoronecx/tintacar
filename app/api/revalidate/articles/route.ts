import { revalidateTag } from "next/cache";
import type { NextRequest } from "next/server";
import { ARTICLES_TAG } from "@/lib/sanity-articles";

// Sanity webhook: refreshes articles, keeping old pages if Sanity is down
export function POST(request: NextRequest) {
  const secret = process.env.SANITY_REVALIDATE_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(ARTICLES_TAG, "max");
  return Response.json({ ok: true });
}
