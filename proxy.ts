import { NextResponse, type NextRequest } from "next/server";

// WordPress answered any letter case (e.g. /Car-Window-Tint/), so mixed-case links go to the lowercase address
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const lowercase = pathname.toLowerCase();
  if (pathname === lowercase) return NextResponse.next();

  const url = request.nextUrl.clone();
  url.pathname = lowercase;
  return NextResponse.redirect(url, 301);
}

export const config = {
  // Page URLs only: skips Next.js assets, the API, files (any path with a dot) and client-side RSC fetches
  matcher: [{ source: "/((?!_next/|api/)[^.]*)", missing: [{ type: "header", key: "rsc" }] }],
};
