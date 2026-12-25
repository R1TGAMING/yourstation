import { NextResponse, type NextRequest } from "next/server";

function isSameOriginRequest(request: NextRequest): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite) return fetchSite === "same-origin";

  const host =
    request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!host) return false;

  const origin = request.headers.get("origin");
  if (origin) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }

  const referer = request.headers.get("referer");
  if (referer) {
    try {
      return new URL(referer).host === host;
    } catch {
      return false;
    }
  }

  return false;
}

export function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api/poster") {
    return NextResponse.next();
  }

  if (!isSameOriginRequest(request)) {
    return NextResponse.json(
      {
        status: 403,
        message: "API hanya dapat diakses dari situs YourStation",
        data: null,
      },
      {
        status: 403,
        headers: { "Cache-Control": "no-store" },
      },
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: "/api/:path*",
};
