import "server-only";
import { z } from "zod";
import {
  AccessDeniedError,
  AccountDisabledError,
  BadCredentialsError,
  SecurityError,
  SessionExpiredError,
} from "pawnote";
import {
  edCredentialsSchema,
  edErrorMessage,
  edFaSchema,
  parseEdGrades,
  type EdCredentials,
  type EdFa,
} from "../domain/ecoledirecte";
import { EdError, edGrades, edLogin, type EdSession } from "./ecoledirecte-client";
import { loginWithToken, pronoteErrorMessage, type PronoteSecret } from "./pronote-client";
import { applyPronoteGrades, readGrades, type Db, type SyncResult } from "./pronote-sync";
import { openToken, sealToken } from "./token-box";

/**
 * Reading ONE school link again, for the button « Synchroniser » (the person's session) and for the scheduled sync
 * (the server's secret key, D-112). Every request names the link's `userId`. The outcome is written on the link:
 * last sync, last error, and `needs_relink` when the service refused the stored credentials, so the scheduled sync
 * stops retrying them (no account lockout) until the person reconnects.
 */

export type SchoolLink = {
  user_id: string;
  provider: "pronote" | "ecoledirecte";
  instance_url: string;
  username: string;
  account_kind: number;
  device_uuid: string;
  token_ciphertext: string;
  import_id: string | null;
};

export type LinkOutcome = { ok: true; result: SyncResult } | { ok: false; message: string; relink: boolean };

export const RELINK_PRONOTE = "La connexion à Pronote a expiré. Déconnecte puis reconnecte ton compte.";
export const RELINK_ED = "La connexion à École Directe a expiré. Déconnecte puis reconnecte ton compte.";

const pronoteSecretSchema = z.object({
  token: z.string().min(1),
  navigatorIdentifier: z.string().optional(),
});
export type EdSecret = EdCredentials & { fa: EdFa | null; accountId: string };
const edSecretSchema = edCredentialsSchema.extend({
  fa: edFaSchema.nullable(),
  accountId: z.string().regex(/^\d{1,12}$/),
});

export function openJson<T>(sealed: string, schema: z.ZodType<T>): T | null {
  const plain = openToken(sealed);
  if (!plain) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(plain));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}
export const sealPronote = (s: PronoteSecret) => sealToken(JSON.stringify(s));
export const openPronote = (sealed: string) => openJson(sealed, pronoteSecretSchema);
export const sealEd = (s: EdSecret) => sealToken(JSON.stringify(s));

/** The service refused the stored credentials themselves: retrying would not help (and could lock the account). */
export function isRelinkError(e: unknown): boolean {
  return (
    e instanceof BadCredentialsError ||
    e instanceof SessionExpiredError ||
    e instanceof SecurityError ||
    e instanceof AccountDisabledError ||
    e instanceof AccessDeniedError ||
    (e instanceof EdError && (e.code === 505 || e.code === 250))
  );
}

async function record(db: Db, link: SchoolLink, fields: Record<string, unknown>) {
  await db
    .from("school_connections")
    .update({ sync_claimed_at: null, ...fields })
    .eq("user_id", link.user_id)
    .eq("provider", link.provider);
}

async function ensureImport(db: Db, link: SchoolLink): Promise<string> {
  if (link.import_id) return link.import_id;
  const batch = await db
    .from("grade_imports")
    .insert({ user_id: link.user_id, source: link.provider })
    .select("id")
    .single();
  if (batch.error) throw new Error("import failed");
  const importId = String(batch.data.id);
  await db
    .from("school_connections")
    .update({ import_id: importId })
    .eq("user_id", link.user_id)
    .eq("provider", link.provider);
  return importId;
}

async function readEd(db: Db, userId: string, importId: string, session: EdSession, accountId: string) {
  const grades = parseEdGrades(await edGrades(session, accountId));
  // École Directe answers for the whole year at once: complete, unless the answer was unreadable.
  return applyPronoteGrades(db, userId, importId, { grades, complete: grades.length > 0 }, "ecoledirecte");
}
export { readEd };

async function run(link: SchoolLink, db: Db): Promise<LinkOutcome> {
  if (link.provider === "pronote") {
    const secret = openPronote(link.token_ciphertext);
    if (!secret) return { ok: false, message: RELINK_PRONOTE, relink: true };
    let login;
    try {
      login = await loginWithToken({
        url: link.instance_url,
        username: link.username,
        kind: link.account_kind,
        deviceUUID: link.device_uuid,
        secret,
      });
    } catch (e) {
      return { ok: false, message: pronoteErrorMessage(e), relink: isRelinkError(e) };
    }
    // The old token no longer works: keep the new one before anything else.
    const saved = await db
      .from("school_connections")
      .update({ token_ciphertext: sealPronote(login.secret) })
      .eq("user_id", link.user_id)
      .eq("provider", "pronote");
    if (saved.error) return { ok: false, message: pronoteErrorMessage(null), relink: false };
    try {
      const importId = await ensureImport(db, link);
      return {
        ok: true,
        result: await applyPronoteGrades(db, link.user_id, importId, await readGrades(login.session)),
      };
    } catch (e) {
      return { ok: false, message: pronoteErrorMessage(e), relink: false };
    }
  }
  const secret = openJson(link.token_ciphertext, edSecretSchema);
  if (!secret) return { ok: false, message: RELINK_ED, relink: true };
  try {
    const login = await edLogin(secret, secret.fa ?? undefined);
    if (login.kind !== "ok")
      return {
        ok: false,
        message: "École Directe repose sa question de sécurité. Déconnecte puis reconnecte ton compte.",
        relink: true,
      };
    const importId = await ensureImport(db, link);
    return { ok: true, result: await readEd(db, link.user_id, importId, login.session, login.accountId) };
  } catch (e) {
    const relink = isRelinkError(e);
    return {
      ok: false,
      message:
        e instanceof EdError && e.code === 505
          ? "École Directe refuse le mot de passe : s'il a changé, déconnecte puis reconnecte ton compte."
          : edErrorMessage(e instanceof EdError ? e.code : null),
      relink,
    };
  }
}

/** Reads one link again and writes the outcome on it. Never throws. */
export async function syncLink(db: Db, link: SchoolLink): Promise<LinkOutcome> {
  let outcome: LinkOutcome;
  try {
    outcome = await run(link, db);
  } catch {
    outcome = {
      ok: false,
      message: link.provider === "pronote" ? pronoteErrorMessage(null) : edErrorMessage(null),
      relink: false,
    };
  }
  await record(
    db,
    link,
    outcome.ok
      ? { last_synced_at: new Date().toISOString(), last_error: null, needs_relink: false }
      : { last_error: outcome.message, needs_relink: outcome.relink },
  );
  return outcome;
}
