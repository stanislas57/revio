"use server";

import { refresh } from "next/cache";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import { groupMessageBodySchema } from "../domain/group-messages";
import { createGroupSchema, groupEmojiSchema } from "../domain/groups";
import { reportReasonSchema, uuidSchema } from "../schemas";
import { USERNAME_REQUIRED, hasUsername } from "./guards";

const ERRORS = {
  P0002: "Ce groupe ou cette invitation n'existe plus.",
  RV002: "Les liens ne sont pas autorisés dans un nom de groupe.",
  RV003: "Tu as écrit beaucoup de messages. Réessaie dans quelques minutes.",
  RV004: "Tu es déjà dans 5 groupes. Quittes-en un d'abord.",
  RV005: "Impossible d'inviter cette personne.",
  RV006: "Ce groupe est complet (8 personnes, invitations comprises).",
  RV007: "Ce groupe a déjà un défi en cours ou en attente.",
  "23514": "Choisis un emoji de la liste.",
};

type Call = [fn: string, args: Record<string, unknown>];

/** Every write goes through a database function, which checks who may do it. */
async function run(
  [fn, args]: Call,
  errors: Partial<Record<string, string>> = {},
): Promise<ActionResult<null>> {
  const { supabase, user } = await requireUser();
  if (!(await hasUsername(supabase, user.id))) return fail({ code: "forbidden", message: USERNAME_REQUIRED });
  const { error } = await supabase.rpc(fn, args);
  if (error) return fail(toActionError(error, { ...ERRORS, ...errors }));
  refresh();
  return succeed(null);
}

const invalid = () => fail<null>({ code: "validation", message: "Demande invalide." });

export async function createGroup(input: {
  name: string;
  goalHours: number;
  emoji?: string | null;
}): Promise<ActionResult<null>> {
  const parsed = createGroupSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? "Groupe invalide." });
  return run([
    "create_group",
    {
      p_name: parsed.data.name,
      p_weekly_goal_minutes: parsed.data.goalHours * 60,
      p_emoji: parsed.data.emoji,
    },
  ]);
}

export async function inviteToGroup(groupId: string, userId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success || !uuidSchema.safeParse(userId).success) return invalid();
  return run(["invite_to_group", { p_group: groupId, p_user: userId }]);
}

export async function respondGroupInvite(groupId: string, accept: boolean): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success || typeof accept !== "boolean") return invalid();
  return run(["respond_group_invite", { p_group: groupId, p_accept: accept }]);
}

export async function leaveGroup(groupId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success) return invalid();
  return run(["leave_group", { p_group: groupId }]);
}

export async function removeGroupMember(groupId: string, userId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success || !uuidSchema.safeParse(userId).success) return invalid();
  return run(["remove_group_member", { p_group: groupId, p_user: userId }]);
}

export async function deleteGroup(groupId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success) return invalid();
  return run(["delete_group", { p_group: groupId }]);
}

/** The owner picks another emoji of the list, or none. */
export async function setGroupEmoji(groupId: string, emoji: string | null): Promise<ActionResult<null>> {
  const parsed = groupEmojiSchema.safeParse(emoji);
  if (!uuidSchema.safeParse(groupId).success || !parsed.success) return invalid();
  return run(["set_group_emoji", { p_group: groupId, p_emoji: parsed.data }]);
}

/** A message in the discussion of a group the caller is a member of. The database refuses links and floods too. */
export async function postGroupMessage(groupId: string, body: string): Promise<ActionResult<null>> {
  const text = groupMessageBodySchema.safeParse(body);
  if (!uuidSchema.safeParse(groupId).success) return invalid();
  if (!text.success)
    return fail({ code: "validation", message: text.error.issues[0]?.message ?? "Message invalide." });
  return run(["post_group_message", { p_group: groupId, p_body: text.data }], {
    P0002: "Tu n'es plus dans ce groupe.",
    RV002: "Les liens ne sont pas autorisés dans la discussion.",
  });
}

/** The author of the message, or the owner of the group. */
export async function deleteGroupMessage(messageId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(messageId).success) return invalid();
  return run(["delete_group_message", { p_message: messageId }], { P0002: "Ce message n'existe plus." });
}

/** The message disappears for the caller at once; after two reporters it disappears for the others too. */
export async function reportGroupMessage(messageId: string, reason: string): Promise<ActionResult<null>> {
  const why = reportReasonSchema.safeParse(reason);
  if (!uuidSchema.safeParse(messageId).success || !why.success) return invalid();
  return run(["report_group_message", { p_message: messageId, p_reason: why.data }], {
    P0002: "Ce message ne peut pas être signalé.",
  });
}

/** The owner of a group challenges a friend, who answers with one of the groups they own. */
export async function challengeGroup(groupId: string, friendId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(groupId).success || !uuidSchema.safeParse(friendId).success) return invalid();
  return run(["challenge_group", { p_group: groupId, p_friend: friendId }], {
    P0002: "Seule la personne qui possède le groupe peut lancer un défi.",
    RV005: "Impossible de défier cette personne.",
  });
}

/** Accept with one of the caller's groups, or decline (`groupId` null). */
export async function respondGroupChallenge(
  challengeId: string,
  groupId: string | null,
): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(challengeId).success) return invalid();
  if (groupId !== null && !uuidSchema.safeParse(groupId).success) return invalid();
  return run(["respond_group_challenge", { p_challenge: challengeId, p_group: groupId }], {
    P0002: "Ce défi n'existe plus ou a expiré.",
    RV005: "Choisis un groupe qui t'appartient, autre que celui qui te défie.",
  });
}

/** The owner of either group stops the challenge, or withdraws the invitation. */
export async function stopGroupChallenge(challengeId: string): Promise<ActionResult<null>> {
  if (!uuidSchema.safeParse(challengeId).success) return invalid();
  return run(["stop_group_challenge", { p_challenge: challengeId }], { P0002: "Ce défi n'existe plus." });
}
