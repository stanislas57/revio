/**
 * Which path a page view records. Pure: used by the browser tracker and by tests.
 * Identifiers in the URL (account ids, invitation codes…) are replaced by a placeholder, so the audience
 * figures group pages by kind and never keep a secret link. The query string and the hash are never kept.
 */

const ALLOWED = /^\/[A-Za-z0-9/_:.-]{0,199}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
/** A segment holding a number or a long token (codes, ids), as opposed to a readable page name. */
const TOKEN = /^(?=.*\d)[A-Za-z0-9_-]{6,}$/;
/** Segments that are followed by a private code. */
const SECRET_AFTER = new Set(["invite"]);

export function normalizeTrackedPath(pathname: string): string | null {
  const clean = pathname.split(/[?#]/)[0] ?? "";
  if (!clean.startsWith("/")) return null;
  const segments = clean.split("/").filter(Boolean);
  const out: string[] = [];
  for (let i = 0; i < segments.length; i++) {
    let seg: string;
    try {
      seg = decodeURIComponent(segments[i]!);
    } catch {
      return null;
    }
    const previous = out[out.length - 1];
    if (previous && SECRET_AFTER.has(previous)) out.push(":code");
    else if (UUID.test(seg) || TOKEN.test(seg)) out.push(":id");
    else out.push(seg);
  }
  const path = `/${out.join("/")}`;
  if (!ALLOWED.test(path)) return null;
  return path;
}

/** The founders' console is never counted as audience. */
export function isTrackable(path: string): boolean {
  return path !== "/admin" && !path.startsWith("/admin/");
}

const LABELS: Record<string, string> = {
  "/": "Page d'accueil publique",
  "/connexion": "Connexion",
  "/accueil": "Accueil",
  "/notes": "Notes",
  "/agenda": "Agenda",
  "/focus": "Focus",
  "/social": "Social",
  "/profil": "Profil",
  "/apercu": "Aperçu",
  "/calculateur/note-a-viser": "Calculateur public",
  "/demo": "Démo",
  "/confidentialite": "Confidentialité",
  "/conditions": "Conditions",
  "/invite/:code": "Lien d'invitation",
  "/mot-de-passe-oublie": "Mot de passe oublié",
};

/** A readable name for a recorded path, or the path itself. */
export function pageLabel(path: string): string {
  return LABELS[path] ?? path;
}
