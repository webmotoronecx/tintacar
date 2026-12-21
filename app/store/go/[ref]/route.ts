import { NextResponse } from "next/server";
import { getStores } from "@/lib/stores";

/**
 * GET /store/go/<ref>/ → the store's page. <ref> is the live store number or the portal's store id, so the franchise
 * portal can link to a store page without knowing the website's page address. Unknown or closed: the store finder.
 */
export async function GET(request: Request, { params }: { params: Promise<{ ref: string }> }) {
  const { ref } = await params;
  const store = /^[\w-]{1,64}$/.test(ref)
    ? (await getStores()).find((s) => s.quoteId === ref || s.portalId === ref || s.sparkId === ref)
    : undefined;
  const target = store ? `/store/${store.slug}/` : "/contact-a-store/";
  return NextResponse.redirect(new URL(target, request.url), 307);
}
