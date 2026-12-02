import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getPublicEnv } from "@/lib/env";
import { HOME_PATH, isProtectedPath, LOGIN_PATH } from "@/lib/routes";

/**
 * Refreshes the Supabase session cookie on every request and redirects
 * anonymous users away from protected routes.
 */
export async function updateSession(request: NextRequest) {
  const env = getPublicEnv();
  const { pathname } = request.nextUrl;

  // Without Supabase configured, protected pages are unreachable (fail closed).
  if (!env) {
    if (isProtectedPath(pathname)) {
      const url = request.nextUrl.clone();
      url.pathname = LOGIN_PATH;
      url.search = "?erreur=config";
      return NextResponse.redirect(url);
    }
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        },
      },
    },
  );

  // Do not put code between createServerClient and getClaims (session refresh).
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);

  if (!isSignedIn && isProtectedPath(pathname)) {
    const url = request.nextUrl.clone();
    url.pathname = LOGIN_PATH;
    url.search = `?suite=${encodeURIComponent(pathname)}`;
    return NextResponse.redirect(url);
  }

  if (isSignedIn && pathname === LOGIN_PATH) {
    // `getClaims` only reads the token (it can be valid for up to an hour after the account was deleted or the
    // sessions were closed everywhere), while the protected pages ask the server through `requireUser`. Trusting the
    // token alone made /connexion send such a person to /accueil and /accueil send them back: a redirect loop.
    // So the server is asked before leaving the login page; if it refuses, the stale session is dropped here and
    // the login form opens.
    const { data: verified } = await supabase.auth.getUser();
    if (verified.user) {
      const url = request.nextUrl.clone();
      url.pathname = HOME_PATH;
      url.search = "";
      return NextResponse.redirect(url);
    }
    await supabase.auth.signOut({ scope: "local" });
    return response;
  }

  return response;
}
