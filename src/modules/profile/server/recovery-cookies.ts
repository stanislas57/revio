import "server-only";
import type { cookies } from "next/headers";

type CookieStore = Awaited<ReturnType<typeof cookies>>;

/**
 * Set after a reset link is accepted: the new-password screen then asks for no current password, so it must not
 * be offered to any other signed-in session (a computer left open). It limits Revio's screens only: whoever
 * holds a session can still call Supabase directly.
 */
const MARKER = "revio-recovery";
const MARKER_SECONDS = 15 * 60;
const REQUESTED = "revio-reset-requested";
/** Supabase's default wait before the same user can ask for another reset e-mail. */
const REQUESTED_SECONDS = 60;

const options = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

export function setRecoveryMarker(store: CookieStore, userId: string): void {
  store.set(MARKER, userId, options(MARKER_SECONDS));
}
export function hasRecoveryMarker(store: CookieStore, userId: string): boolean {
  return store.get(MARKER)?.value === userId;
}
export function clearRecoveryMarker(store: CookieStore): void {
  store.delete(MARKER);
}
export function markResetRequested(store: CookieStore, fingerprint: string): void {
  store.set(REQUESTED, fingerprint, options(REQUESTED_SECONDS));
}
export function wasResetJustRequested(store: CookieStore, fingerprint: string): boolean {
  return store.get(REQUESTED)?.value === fingerprint;
}
