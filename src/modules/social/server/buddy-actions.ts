"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { cheerSchema, meetingSchema } from "../domain/buddy";
import { uuidSchema } from "../schemas";
import { sendBuddyInvitePush } from "./buddy-invite-push";
import { USERNAME_REQUIRED, hasUsername } from "./guards";

const ERRORS = {
  P0002: "Ce binôme ou cette proposition n'existe plus.",
  RV002: "Les liens ne sont pas autorisés.",
  RV007: "Tu ne peux proposer un binôme qu'à un ami.",
  RV008: "Tu as déjà un binôme.",
  RV009: "Tu as déjà une proposition en attente. Annule-la d'abord.",
  RV010: "Cette personne n'est plus disponible.",
  "23505": "Une proposition existe déjà entre vous.",
  "22023": "Choisis un moment dans les 30 prochains jours.",
};

/** Every write goes through a database function, which checks who may do it. */
async function run(fn: string, args: Record<string, unknown>): Promise<ActionResult<null>> {
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { error } = await supabase.rpc(fn, args);
  if (error) return fail(toActionError(error, ERRORS));
  refresh();
  return succeed(null);
}

const invalid = () => fail<null>({ code: "validation", message: "Demande invalide." });

export async function proposeBuddy(userId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(userId).success) return invalid();
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { data, error } = await supabase.rpc("propose_buddy", { p_user: userId });
  if (error) return fail(toActionError(error, ERRORS));
  // The friend's phone hears about it after the answer is sent (D-146); a failed push never fails the proposal.
  const buddyId = uuidSchema.safeParse(data);
  if (buddyId.success) after(() => sendBuddyInvitePush(buddyId.data));
  refresh();
  return succeed(null);
}

export async function respondBuddy(id: string, accept: boolean): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(id).success || typeof accept !== "boolean") return invalid();
  return run("respond_buddy", { p_id: id, p_accept: accept });
}

export async function endBuddy(id: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(id).success) return invalid();
  return run("end_buddy", { p_id: id });
}

/** « Encourager » (D-93): `sent: false` when the buddy was already cheered today. Nothing on the page changes. */
export async function cheerBuddy(emoji: unknown = "💪"): Promise<ActionResult<{ sent: boolean }>> {
  const { supabase, user } = await requireUser();
  const cheer = cheerSchema.safeParse(emoji);
  if (!cheer.success) return fail({ code: "validation", message: "Encouragement inconnu." });
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { data, error } = await supabase.rpc("cheer_buddy", { p_emoji: cheer.data });
  if (error) return fail(toActionError(error, ERRORS));
  return succeed({ sent: data === true });
}

/** `meeting: null` removes it. */
export async function setBuddyMeeting(
  id: string,
  meeting: { at: string; label: string } | null,
): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(id).success) return invalid();
  if (meeting === null) return run("set_buddy_meeting", { p_id: id, p_at: null, p_label: null });
  const parsed = meetingSchema.safeParse(meeting);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Rendez-vous invalide." });
  return run("set_buddy_meeting", { p_id: id, p_at: parsed.data.at, p_label: parsed.data.label });
}
