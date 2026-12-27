"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import {
  ED_API,
  edCredentialsSchema,
  edErrorMessage,
  edFaSchema,
  parseEdGrades,
  parseEdQuestion,
  type EdCredentials,
  type EdFa,
} from "../domain/ecoledirecte";
import { EdError, edAnswer, edGrades, edLogin, edQuestion, type EdSession } from "./ecoledirecte-client";
import { applyPronoteGrades, type SyncResult } from "./pronote-sync";
import { canStoreSchoolTokens, openToken, sealToken } from "./token-box";

const UNAVAILABLE = "La connexion à École Directe n'est pas encore activée sur Revio.";
const PROVIDER = "ecoledirecte";
const MIN_GAP_MS = 2 * 60_000;
/** The security question must be answered within this time. */
const PENDING_MS = 10 * 60_000;

type Db = Awaited<ReturnType<typeof requireUser>>["supabase"];
type Secret = EdCredentials & { fa: EdFa | null; accountId: string };

const secretSchema = edCredentialsSchema.extend({
  fa: edFaSchema.nullable(),
  accountId: z.string().regex(/^\d{1,12}$/),
});
const pendingSchema = z.object({
  at: z.number(),
  session: z.object({ cookies: z.string(), gtk: z.string().nullable(), token: z.string().min(1) }),
});

const message = (e: unknown) => edErrorMessage(e instanceof EdError ? e.code : null);

function openJson<T>(sealed: string, schema: z.ZodType<T>): T | null {
  const plain = openToken(sealed);
  if (!plain) return null;
  try {
    const parsed = schema.safeParse(JSON.parse(plain));
    return parsed.success ? parsed.data : null;
  } catch {
    return null;
  }
}

export type EdConnectResult =
  | { state: "connected"; sync: SyncResult | null }
  | { state: "question"; question: string; choices: { label: string; value: string }[]; pending: string };

async function readAndApply(
  db: Db,
  importId: string,
  session: EdSession,
  accountId: string,
): Promise<SyncResult> {
  const grades = parseEdGrades(await edGrades(session, accountId));
  // École Directe answers for the whole year at once: complete, unless the answer was unreadable.
  return applyPronoteGrades(db, importId, { grades, complete: grades.length > 0 }, "ecoledirecte");
}

/** Saves the link (credentials ENCRYPTED, D-111) and reads the grades once. */
async function store(
  db: Db,
  userId: string,
  creds: EdCredentials,
  fa: EdFa | null,
  login: Extract<Awaited<ReturnType<typeof edLogin>>, { kind: "ok" }>,
): Promise<ActionResult<EdConnectResult>> {
  const batch = await db.from("grade_imports").insert({ source: PROVIDER }).select("id").single();
  if (batch.error) return fail(toActionError(batch.error));
  const importId = String(batch.data.id);
  const secret: Secret = { ...creds, fa, accountId: login.accountId };
  const { error } = await db.from("school_connections").insert({
    provider: PROVIDER,
    instance_url: ED_API,
    username: login.accountId,
    account_kind: 1,
    device_uuid: randomUUID(),
    token_ciphertext: sealToken(JSON.stringify(secret)),
    establishment: login.establishment,
    import_id: importId,
  });
  if (error) {
    await db.from("grade_imports").delete().eq("id", importId);
    return fail(toActionError(error, { "23505": "Ton compte École Directe est déjà connecté." }));
  }
  try {
    const sync = await readAndApply(db, importId, login.session, login.accountId);
    await db
      .from("school_connections")
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq("user_id", userId)
      .eq("provider", PROVIDER);
    refresh();
    return succeed({ state: "connected", sync });
  } catch (e) {
    await db
      .from("school_connections")
      .update({ last_error: message(e) })
      .eq("user_id", userId)
      .eq("provider", PROVIDER);
    refresh();
    return succeed({ state: "connected", sync: null });
  }
}

/**
 * Links the person's own École Directe account with its identifier and password. If École Directe asks its security
 * question, nothing is saved yet: the question comes back with an encrypted, short-lived « pending » session.
 */
export async function connectEcoleDirecte(input: {
  identifiant: string;
  motdepasse: string;
}): Promise<ActionResult<EdConnectResult>> {
  if (!canStoreSchoolTokens()) return fail({ code: "forbidden", message: UNAVAILABLE });
  const creds = edCredentialsSchema.safeParse(input);
  if (!creds.success)
    return fail({ code: "validation", message: creds.error.issues[0]?.message ?? "Données invalides." });
  const { supabase, user } = await requireUser();
  const existing = await supabase
    .from("school_connections")
    .select("user_id")
    .eq("provider", PROVIDER)
    .limit(1);
  if (existing.error) return fail(toActionError(existing.error));
  if (existing.data.length > 0)
    return fail({ code: "conflict", message: "Ton compte École Directe est déjà connecté." });
  try {
    const login = await edLogin(creds.data);
    if (login.kind === "ok") return store(supabase, user.id, creds.data, null, login);
    const question = parseEdQuestion(await edQuestion(login.session));
    if (!question) return fail({ code: "internal", message: edErrorMessage(null) });
    return succeed({
      state: "question",
      ...question,
      pending: sealToken(JSON.stringify({ at: Date.now(), session: login.session })),
    });
  } catch (e) {
    return fail({ code: "validation", message: message(e) });
  }
}

/** Answers École Directe's security question, then links the account (the answer is kept, encrypted). */
export async function answerEcoleDirecte(input: {
  identifiant: string;
  motdepasse: string;
  pending: string;
  choice: string;
}): Promise<ActionResult<EdConnectResult>> {
  if (!canStoreSchoolTokens()) return fail({ code: "forbidden", message: UNAVAILABLE });
  const creds = edCredentialsSchema.safeParse(input);
  const choice = z.string().min(1).max(4000).safeParse(input?.choice);
  if (!creds.success || !choice.success) return fail({ code: "validation", message: "Choisis une réponse." });
  const pending = openJson(String(input?.pending ?? "").slice(0, 20_000), pendingSchema);
  if (!pending || Date.now() - pending.at > PENDING_MS)
    return fail({ code: "validation", message: "La question a expiré. Recommence la connexion." });
  const { supabase, user } = await requireUser();
  try {
    const fa = await edAnswer(pending.session, choice.data);
    const login = await edLogin(creds.data, fa);
    if (login.kind !== "ok")
      return fail({ code: "validation", message: "Réponse refusée par École Directe." });
    return store(supabase, user.id, creds.data, fa, login);
  } catch (e) {
    return fail({ code: "validation", message: message(e) });
  }
}

/** Reads École Directe again: logs in with the kept (decrypted) credentials and security answer. */
export async function syncEcoleDirecte(
  options: { force?: boolean } = {},
): Promise<ActionResult<SyncResult | null>> {
  if (!canStoreSchoolTokens()) return fail({ code: "forbidden", message: UNAVAILABLE });
  const { supabase, user } = await requireUser();
  const row = await supabase
    .from("school_connections")
    .select("token_ciphertext, import_id, last_synced_at")
    .eq("provider", PROVIDER)
    .limit(1);
  if (row.error) return fail(toActionError(row.error));
  const conn = row.data[0];
  if (!conn) return fail({ code: "not_found", message: "Aucun compte École Directe n'est connecté." });
  const last = conn.last_synced_at ? Date.parse(String(conn.last_synced_at)) : 0;
  if (Date.now() - last < (options.force ? 20_000 : MIN_GAP_MS)) return succeed(null);

  const setError = async (text: string) => {
    await supabase
      .from("school_connections")
      .update({ last_error: text })
      .eq("user_id", user.id)
      .eq("provider", PROVIDER);
    refresh();
    return fail<SyncResult | null>({ code: "internal", message: text });
  };
  const secret = openJson(String(conn.token_ciphertext), secretSchema);
  if (!secret)
    return setError("La connexion à École Directe a expiré. Déconnecte puis reconnecte ton compte.");
  let importId = conn.import_id ? String(conn.import_id) : null;
  try {
    const login = await edLogin(secret, secret.fa ?? undefined);
    if (login.kind !== "ok")
      return setError("École Directe repose sa question de sécurité. Déconnecte puis reconnecte ton compte.");
    if (!importId) {
      const batch = await supabase.from("grade_imports").insert({ source: PROVIDER }).select("id").single();
      if (batch.error) return fail(toActionError(batch.error));
      importId = String(batch.data.id);
      await supabase
        .from("school_connections")
        .update({ import_id: importId })
        .eq("user_id", user.id)
        .eq("provider", PROVIDER);
    }
    const result = await readAndApply(supabase, importId, login.session, login.accountId);
    await supabase
      .from("school_connections")
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq("user_id", user.id)
      .eq("provider", PROVIDER);
    refresh();
    return succeed(result);
  } catch (e) {
    return setError(
      e instanceof EdError && e.code === 505
        ? "École Directe refuse le mot de passe : s'il a changé, déconnecte puis reconnecte ton compte."
        : message(e),
    );
  }
}

/** Removes the link and the encrypted credentials. With `erase`, the grades the sync brought go too. */
export async function disconnectEcoleDirecte(input: { erase: boolean }): Promise<ActionResult<null>> {
  const erase = z.boolean().safeParse(input?.erase);
  if (!erase.success) return fail({ code: "validation", message: "Choix invalide." });
  const { supabase, user } = await requireUser();
  const row = await supabase.from("school_connections").select("import_id").eq("provider", PROVIDER).limit(1);
  if (row.error) return fail(toActionError(row.error));
  const importId = row.data[0]?.import_id ? String(row.data[0].import_id) : null;
  const { error } = await supabase
    .from("school_connections")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", PROVIDER);
  if (error) return fail(toActionError(error));
  if (erase.data) {
    const [a, b] = await Promise.all([
      importId ? supabase.from("grade_imports").delete().eq("id", importId) : null,
      supabase.from("subjects").update({ external_id: null }).like("external_id", "ecoledirecte:%"),
    ]);
    if (a?.error || b.error)
      return fail({
        code: "internal",
        message: "Le compte est déconnecté, mais certaines notes École Directe n'ont pas pu être effacées.",
      });
  } else {
    await supabase
      .from("grades")
      .update({ external_id: null, import_id: null })
      .like("external_id", "ecoledirecte:%");
    await supabase
      .from("subjects")
      .update({ external_id: null, import_id: null })
      .like("external_id", "ecoledirecte:%");
    if (importId) await supabase.from("grade_imports").delete().eq("id", importId);
  }
  refresh();
  return succeed(null);
}
