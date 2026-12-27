"use server";

import { randomUUID } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { parsePronoteQr, pronotePinSchema } from "../domain/pronote";
import { loginWithQr, loginWithToken, pronoteErrorMessage, type PronoteSecret } from "./pronote-client";
import { applyPronoteGrades, readGrades, type SyncResult } from "./pronote-sync";
import { canStoreSchoolTokens, openToken, sealToken } from "./token-box";

const UNAVAILABLE = "La connexion à Pronote n'est pas encore activée sur Revio.";
/** Between two syncs, so Pronote is never called in a loop. */
const MIN_GAP_MS = 2 * 60_000;

const connectSchema = z.object({ qrText: z.string().min(2).max(10_000), pin: pronotePinSchema });

const seal = (s: PronoteSecret) => sealToken(JSON.stringify(s));
function open(sealed: string): PronoteSecret | null {
  const plain = openToken(sealed);
  if (!plain) return null;
  const parsed = z
    .object({ token: z.string().min(1), navigatorIdentifier: z.string().optional() })
    .safeParse(JSON.parse(plain));
  return parsed.success ? parsed.data : null;
}

/**
 * Links the person's Pronote account with the QR code of the Pronote mobile app and its 4-digit code, then
 * synchronises once. No password: only the session token Pronote gives back, encrypted (D-110).
 */
export async function connectPronote(input: {
  qrText: string;
  pin: string;
}): Promise<ActionResult<SyncResult>> {
  if (!canStoreSchoolTokens()) return fail({ code: "forbidden", message: UNAVAILABLE });
  const parsed = connectSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Données invalides." });
  const qr = parsePronoteQr(parsed.data.qrText);
  if (!qr)
    return fail({ code: "validation", message: "Ce QR code n'est pas un QR code de connexion Pronote." });
  const { supabase, user } = await requireUser();
  const existing = await supabase
    .from("school_connections")
    .select("user_id")
    .eq("provider", "pronote")
    .limit(1);
  if (existing.error) return fail(toActionError(existing.error));
  if (existing.data.length > 0)
    return fail({ code: "conflict", message: "Ton compte Pronote est déjà connecté." });

  const deviceUUID = randomUUID();
  let login;
  try {
    login = await loginWithQr(qr, parsed.data.pin, deviceUUID);
  } catch (e) {
    return fail({ code: "validation", message: pronoteErrorMessage(e) });
  }
  const batch = await supabase.from("grade_imports").insert({ source: "pronote" }).select("id").single();
  if (batch.error) return fail(toActionError(batch.error));
  const importId = String(batch.data.id);
  const establishment = login.session.userResource.establishmentName?.slice(0, 120) || null;
  const { error } = await supabase.from("school_connections").insert({
    instance_url: login.url,
    username: login.username,
    account_kind: login.kind,
    device_uuid: deviceUUID,
    token_ciphertext: seal(login.secret),
    establishment,
    import_id: importId,
  });
  if (error) {
    await supabase.from("grade_imports").delete().eq("id", importId);
    return fail(toActionError(error, { "23514": "Ce serveur Pronote n'est pas accepté." }));
  }
  try {
    const result = await applyPronoteGrades(supabase, importId, await readGrades(login.session));
    await supabase
      .from("school_connections")
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq("user_id", user.id)
      .eq("provider", "pronote");
    refresh();
    return succeed(result);
  } catch (e) {
    const message = pronoteErrorMessage(e);
    await supabase
      .from("school_connections")
      .update({ last_error: message })
      .eq("user_id", user.id)
      .eq("provider", "pronote");
    refresh();
    return fail({
      code: "internal",
      message: `Compte connecté, mais ${message.charAt(0).toLowerCase()}${message.slice(1)}`,
    });
  }
}

/** Reads Pronote again with the stored token (replaced at once by the new one Pronote gives). */
export async function syncPronote(
  options: { force?: boolean } = {},
): Promise<ActionResult<SyncResult | null>> {
  if (!canStoreSchoolTokens()) return fail({ code: "forbidden", message: UNAVAILABLE });
  const { supabase, user } = await requireUser();
  const row = await supabase
    .from("school_connections")
    .select("instance_url, username, account_kind, device_uuid, token_ciphertext, import_id, last_synced_at")
    .eq("provider", "pronote")
    .limit(1);
  if (row.error) return fail(toActionError(row.error));
  const conn = row.data[0];
  if (!conn) return fail({ code: "not_found", message: "Aucun compte Pronote n'est connecté." });
  const last = conn.last_synced_at ? Date.parse(String(conn.last_synced_at)) : 0;
  if (Date.now() - last < MIN_GAP_MS && !options.force) return succeed(null);
  if (Date.now() - last < 20_000) return succeed(null);

  const secret = open(String(conn.token_ciphertext));
  const setError = async (message: string) => {
    await supabase
      .from("school_connections")
      .update({ last_error: message })
      .eq("user_id", user.id)
      .eq("provider", "pronote");
    refresh();
    return fail<SyncResult | null>({ code: "internal", message });
  };
  if (!secret) return setError("La connexion à Pronote a expiré. Déconnecte puis reconnecte ton compte.");
  let login;
  try {
    login = await loginWithToken({
      url: String(conn.instance_url),
      username: String(conn.username),
      kind: Number(conn.account_kind),
      deviceUUID: String(conn.device_uuid),
      secret,
    });
  } catch (e) {
    return setError(pronoteErrorMessage(e));
  }
  // The old token no longer works: keep the new one before anything else.
  const saved = await supabase
    .from("school_connections")
    .update({ token_ciphertext: seal(login.secret) })
    .eq("user_id", user.id)
    .eq("provider", "pronote");
  if (saved.error) return fail(toActionError(saved.error));

  let importId = conn.import_id ? String(conn.import_id) : null;
  if (!importId) {
    const batch = await supabase.from("grade_imports").insert({ source: "pronote" }).select("id").single();
    if (batch.error) return fail(toActionError(batch.error));
    importId = String(batch.data.id);
    await supabase
      .from("school_connections")
      .update({ import_id: importId })
      .eq("user_id", user.id)
      .eq("provider", "pronote");
  }
  try {
    const result = await applyPronoteGrades(supabase, importId, await readGrades(login.session));
    await supabase
      .from("school_connections")
      .update({ last_synced_at: new Date().toISOString(), last_error: null })
      .eq("user_id", user.id)
      .eq("provider", "pronote");
    refresh();
    return succeed(result);
  } catch (e) {
    return setError(pronoteErrorMessage(e));
  }
}

/**
 * Removes the link (and the encrypted token). With `erase`, the subjects and grades the sync created go too; the
 * subjects that existed before stay, with the grades typed by hand.
 */
export async function disconnectPronote(input: { erase: boolean }): Promise<ActionResult<null>> {
  const erase = z.boolean().safeParse(input?.erase);
  if (!erase.success) return fail({ code: "validation", message: "Choix invalide." });
  const { supabase, user } = await requireUser();
  const row = await supabase
    .from("school_connections")
    .select("import_id")
    .eq("provider", "pronote")
    .limit(1);
  if (row.error) return fail(toActionError(row.error));
  const importId = row.data[0]?.import_id ? String(row.data[0].import_id) : null;
  const { error } = await supabase
    .from("school_connections")
    .delete()
    .eq("user_id", user.id)
    .eq("provider", "pronote");
  if (error) return fail(toActionError(error));
  if (erase.data) {
    const linked = supabase.from("subjects").update({ external_id: null }).like("external_id", "pronote:%");
    const imported = importId ? supabase.from("grade_imports").delete().eq("id", importId) : null;
    const [a, b] = await Promise.all([imported, linked]);
    if (a?.error || b.error)
      return fail({
        code: "internal",
        message: "Le compte est déconnecté, mais certaines notes Pronote n'ont pas pu être effacées.",
      });
  } else {
    // Kept grades become ordinary ones: a later connection starts afresh.
    await supabase
      .from("grades")
      .update({ external_id: null, import_id: null })
      .like("external_id", "pronote:%");
    await supabase
      .from("subjects")
      .update({ external_id: null, import_id: null })
      .like("external_id", "pronote:%");
    if (importId) await supabase.from("grade_imports").delete().eq("id", importId);
  }
  refresh();
  return succeed(null);
}
