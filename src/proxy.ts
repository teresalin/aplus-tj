import { getToken } from "next-auth/jwt";
import { NextResponse, type NextRequest } from "next/server";
import { STAFF_ROLES } from "@/lib/auth/roles";
import { LANGUAGE_HEADER, languageAt } from "@/modules/landing/languages";

/**
 * Coarse gate for the whole app: every matched route requires a signed-in
 * staff member, except the landing pages in other languages. Route handlers and
 * pages still check roles themselves.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isApi = pathname.startsWith("/api/");

  const language = languageAt(pathname);
  if (language) {
    const headers = new Headers(request.headers);
    headers.set(LANGUAGE_HEADER, language);
    return NextResponse.next({ request: { headers } });
  }

  const token = await getToken({
    req: request,
    secret: process.env.NEXTAUTH_SECRET,
  });

  if (!token) {
    if (isApi) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const signInUrl = new URL("/api/auth/signin", request.url);
    signInUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return NextResponse.redirect(signInUrl);
  }

  if (!STAFF_ROLES.includes(token.role ?? "user")) {
    return isApi
      ? NextResponse.json({ error: "Forbidden" }, { status: 403 })
      : NextResponse.redirect(new URL("/no-access", request.url));
  }

  return NextResponse.next();
}

export const config = {
  // Everything except the public landing page ("/"), NextAuth's own endpoints,
  // the no-access page, the files for search engines, and static assets.
  matcher: [
    "/((?!api/auth|no-access|robots\\.txt$|sitemap\\.xml$|_next/static|_next/image|favicon\\.ico|.*\\.(?:png|jpg|jpeg|svg|ico)$).+)",
  ],
};
