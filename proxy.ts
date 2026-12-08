import { NextResponse, type NextRequest } from "next/server";

/**
 * Content-negotiation proxy: when an AI agent requests `Accept: text/markdown`
 * on a page route, rewrite internally to `/api/markdown` while leaving normal
 * browser HTML traffic untouched.
 */
export function proxy(request: NextRequest) {
  if (request.method !== "GET" && request.method !== "HEAD") {
    return NextResponse.next();
  }

  const accept = (request.headers.get("accept") ?? "").toLowerCase();
  if (accept.includes("text/markdown")) {
    const url = request.nextUrl.clone();
    const originalPath = request.nextUrl.pathname;
    const query = request.nextUrl.searchParams.get("q");

    url.pathname = "/api/markdown";
    url.search = "";
    url.searchParams.set("path", originalPath);
    if (query) {
      url.searchParams.set("q", query);
    }

    return NextResponse.rewrite(url);
  }

  const response = NextResponse.next();
  response.headers.append("Vary", "Accept");
  return response;
}

export const config = {
  matcher: [
    "/((?!api/|_next/static|_next/image|favicon\\.ico|robots\\.txt|sitemap\\.xml|sitemap/|llms\\.txt|ads\\.txt|manifest\\.webmanifest|.*\\.[a-zA-Z0-9]+$).*)",
  ],
};
