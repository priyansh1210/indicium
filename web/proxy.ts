import { NextResponse, type NextRequest } from "next/server";

import { SESSION_COOKIE } from "./lib/session";

// Machine clients (an EHR, a provider portal) submit requests with an API key. Where Caddy fronts
// the stack it sends /api/* to the API itself; where the web app is the only way in (Azure),
// these two routes pass through to the API and nothing else does: operations and schema
// endpoints stay private. The API checks the key and limits the body size.
const SUBMIT = new Set(["/api/cases", "/api/cases/fhir"]);

// An optimistic check only: without a session cookie, the front door shows what Indicium is and
// any other page asks to sign in. Whether the session is still valid is decided by the API on
// every call (lib/api.ts sends an expired one to sign-in too).
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  if (request.method === "POST" && SUBMIT.has(pathname)) {
    const api = process.env.API_URL ?? "http://localhost:8000";
    return NextResponse.rewrite(new URL(pathname.slice("/api".length), api));
  }
  if (request.cookies.has(SESSION_COOKIE)) return;
  const wanted = pathname + request.nextUrl.search;
  if (wanted === "/") return NextResponse.redirect(new URL("/welcome", request.url));
  const login = new URL("/login", request.url);
  login.searchParams.set("next", wanted);
  return NextResponse.redirect(login);
}

export const config = {
  matcher: ["/((?!login|welcome|register|forgot-password|set-password|verify-email|_next/|favicon.ico|icon.svg).*)"],
};
