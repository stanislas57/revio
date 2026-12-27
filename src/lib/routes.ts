export const LOGIN_PATH = "/connexion";
/** Same page, opened on the sign-up form. */
export const SIGNUP_PATH = `${LOGIN_PATH}?mode=inscription`;
/** Where the app opens: Notes, the first use of Revio (D-90). `/accueil` only redirects here. */
export const HOME_PATH = "/notes";

/** Routes that require a signed-in user. Keep in sync with src/app/(app). */
export const PROTECTED_PREFIXES = ["/accueil", "/focus", "/social", "/profil", "/notes", "/admin"] as const;

export function isProtectedPath(pathname: string): boolean {
  return PROTECTED_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/** Only allow same-site relative redirects (prevents open redirects). */
export function safeNextPath(next: string | null | undefined): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return HOME_PATH;
  }
  return next;
}
