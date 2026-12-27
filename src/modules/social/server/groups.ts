import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { ChallengeInvitation, GroupChallenge, StudyGroup } from "../contracts";
import { endsInLabel } from "../domain/group-challenges";
import { ago } from "../domain/group-messages";
import { toGroupEmoji } from "../domain/groups";
import {
  PROFILE_COLUMNS,
  challengeInvitationRowSchema,
  groupChallengeRowSchema,
  groupMemberRowSchema,
  groupMessageRowSchema,
  groupProgressRowSchema,
  profileRowSchema,
} from "../schemas";
import { toPublicUser } from "./mappers";

const groupRowSchema = z.object({
  id: z.string(),
  name: z.string(),
  owner_id: z.string().nullable(),
  weekly_goal_minutes: z.number(),
  emoji: z.string().nullable(),
  created_at: z.string(),
});

const FAILED = "Impossible de charger tes groupes.";

function toChallenge(
  row: z.infer<typeof groupChallengeRowSchema> | undefined,
  now: number,
): GroupChallenge | null {
  if (!row) return null;
  return {
    id: row.id,
    status: row.status,
    other:
      row.other_name === null
        ? null
        : { name: row.other_name, emoji: toGroupEmoji(row.other_emoji), members: row.other_members ?? 0 },
    myScore: row.my_score,
    otherScore: row.other_score,
    endsIn: row.status === "active" && row.ends_at ? endsInLabel(row.ends_at, now) : null,
    endsAt: row.ends_at,
    expiresAt: row.expires_at,
  };
}

/** The caller's groups and pending invitations (RLS: nothing else is readable). Oldest first. */
export async function listMyGroups(): Promise<StudyGroup[]> {
  const { supabase, user } = await requireUser();
  const now = Date.now();
  const [groups, rows] = await Promise.all([
    supabase
      .from("groups")
      .select("id, name, owner_id, weekly_goal_minutes, emoji, created_at")
      .order("created_at", { ascending: true }),
    supabase.from("group_members").select("group_id, user_id, status, invited_by"),
  ]);
  if (groups.error || rows.error) throw new Error(FAILED);
  const members = groupMemberRowSchema.array().parse(rows.data ?? []);

  // Names of the invited people and of whoever invited the caller.
  const ids = [...new Set(members.flatMap((m) => [m.user_id, ...(m.invited_by ? [m.invited_by] : [])]))];
  const people = ids.length
    ? await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", ids)
    : { data: [], error: null };
  if (people.error) throw new Error(FAILED);
  const profiles = new Map(
    profileRowSchema
      .array()
      .parse(people.data ?? [])
      .map((p) => [p.id, toPublicUser(p)]),
  );

  return Promise.all(
    groupRowSchema
      .array()
      .parse(groups.data ?? [])
      .map(async (g): Promise<StudyGroup> => {
        const mine = members.find((m) => m.group_id === g.id && m.user_id === user.id);
        const base = {
          id: g.id,
          name: g.name,
          emoji: toGroupEmoji(g.emoji),
          goalMinutes: g.weekly_goal_minutes,
          isOwner: g.owner_id === user.id,
        };
        if (mine?.status !== "member") {
          const inviter = mine?.invited_by ? profiles.get(mine.invited_by) : undefined;
          return {
            ...base,
            status: "invited",
            invitedBy: inviter ?? null,
            members: [],
            invited: [],
            messages: [],
            challenge: null,
          };
        }
        const [progress, messages, challenge] = await Promise.all([
          supabase.rpc("group_week_progress", { p_group: g.id }),
          supabase.rpc("group_messages_list", { p_group: g.id }),
          supabase.rpc("group_challenge_status", { p_group: g.id }),
        ]);
        if (progress.error) throw new Error(FAILED);
        // The discussion and the challenge are extras: without them the group still shows.
        if (messages.error)
          console.error("[social] group messages could not be loaded:", messages.error.message);
        if (challenge.error)
          console.error("[social] group challenge could not be loaded:", challenge.error.message);
        return {
          ...base,
          status: "member",
          invitedBy: null,
          members: groupProgressRowSchema
            .array()
            .parse(progress.data ?? [])
            .map((r) => ({
              user: {
                id: r.user_id,
                username: r.username,
                displayName: r.display_name,
                avatarUrl: r.avatar_url,
              },
              minutes: r.minutes,
              isMe: r.is_me,
            })),
          invited: members
            .filter((m) => m.group_id === g.id && m.status === "invited")
            .flatMap((m) => profiles.get(m.user_id) ?? []),
          messages: groupMessageRowSchema
            .array()
            .parse(messages.error ? [] : (messages.data ?? []))
            .map((r) => ({
              id: r.id,
              author: {
                id: r.user_id,
                username: r.username,
                displayName: r.display_name,
                avatarUrl: r.avatar_url,
              },
              body: r.body,
              createdAt: r.created_at,
              ago: ago(r.created_at, now),
              isMine: r.is_mine,
              canDelete: r.can_delete,
              hidden: r.hidden,
            })),
          challenge: challenge.error
            ? null
            : toChallenge(groupChallengeRowSchema.array().parse(challenge.data ?? [])[0], now),
        };
      }),
  );
}

/** Challenges sent to the caller by friends, still waiting for an answer. */
export async function listChallengeInvitations(): Promise<ChallengeInvitation[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("group_challenge_invitations");
  if (error) throw new Error(FAILED);
  return challengeInvitationRowSchema
    .array()
    .parse(data ?? [])
    .map((r) => ({
      id: r.id,
      group: { name: r.group_name, emoji: toGroupEmoji(r.group_emoji), members: r.group_members },
      from:
        r.from_id && r.from_display_name !== null
          ? {
              id: r.from_id,
              username: r.from_username,
              displayName: r.from_display_name,
              avatarUrl: r.from_avatar_url,
            }
          : null,
      expiresAt: r.expires_at,
    }));
}
