import { z } from "zod";

export const uuidSchema = z.uuid();

export const profileRowSchema = z.object({
  id: z.string(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
});
export type ProfileRow = z.infer<typeof profileRowSchema>;

export const PROFILE_COLUMNS = "id, username, display_name, avatar_url";

export const friendshipRowSchema = z.object({
  id: z.string(),
  requester_id: z.string(),
  addressee_id: z.string(),
  status: z.enum(["pending", "accepted"]),
  created_at: z.string(),
  responded_at: z.string().nullable(),
});

export const statsRowSchema = z.object({
  user_id: z.string(),
  total_xp: z.number(),
  current_streak: z.number(),
  last_validated_on: z.string().nullable(),
});

export const liveRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  started_at: z.string(),
  paused_at: z.string().nullable(),
  paused_seconds: z.number(),
  last_heartbeat_at: z.string(),
  planned_minutes: z.number().nullable(),
});

export const postRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  type: z.enum(["study_session_completed", "sheet_shared"]),
  sheet_id: z.string().nullish(),
  subject_name: z.string().nullable(),
  duration_minutes: z.number(),
  earned_xp: z.number(),
  streak_days: z.number(),
  created_at: z.string(),
});

export const reactionKindSchema = z.enum(["bravo", "bolt", "heart"]);

export const reactionRowSchema = z.object({
  post_id: z.string(),
  user_id: z.string(),
  kind: reactionKindSchema,
});

export const commentRowSchema = z.object({
  id: z.string(),
  post_id: z.string(),
  user_id: z.string(),
  body: z.string(),
  hidden_at: z.string().nullable(),
  created_at: z.string(),
});

export const reportReasonSchema = z.enum(["insult", "harassment", "personal_info", "other"]);

/** Prefix of a username: 3 to 24 characters among a-z, 0-9 and _. */
export const searchQuerySchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, { error: "Tape 3 à 24 caractères : lettres, chiffres ou _." });

export const feedInputSchema = z.object({
  cursor: z.string().max(40).optional(),
  limit: z.number().int().min(1).max(20).optional(),
});

/** One row of `weekly_leaderboard()` (XP only: the function exposes no grade). */
export const leaderboardRowSchema = z.object({
  user_id: z.string(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  weekly_xp: z.number().int(),
  rank: z.number().int(),
  is_me: z.boolean(),
});
export type LeaderboardRow = z.infer<typeof leaderboardRowSchema>;
export const notificationRowSchema = z.object({
  id: z.string(),
  kind: z.enum([
    "friend_request",
    "friend_accepted",
    "post_reaction",
    "post_comment",
    "session_joined",
    "group_invite",
    "buddy_request",
    "buddy_accepted",
    "duel_request",
    "duel_finished",
    "group_challenge",
    "buddy_cheer",
  ]),
  actor_id: z.string(),
  read_at: z.string().nullable(),
  created_at: z.string(),
  cheer: z.string().nullable().optional(),
});

export const notificationPrefsRowSchema = z.object({
  notify_friend_requests: z.boolean(),
  notify_friend_accepted: z.boolean(),
  notify_reactions: z.boolean(),
  notify_comments: z.boolean(),
});

export const notificationPrefsInputSchema = z.object({
  friendRequests: z.boolean(),
  friendAccepted: z.boolean(),
  reactions: z.boolean(),
  comments: z.boolean(),
});

export const groupMemberRowSchema = z.object({
  group_id: z.string(),
  user_id: z.string(),
  status: z.enum(["invited", "member"]),
  invited_by: z.string().nullable(),
});

/** One row of `group_messages_list()`. */
export const groupMessageRowSchema = z.object({
  id: z.string(),
  user_id: z.string(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  body: z.string(),
  created_at: z.string(),
  is_mine: z.boolean(),
  can_delete: z.boolean(),
  hidden: z.boolean(),
});

/** One row of `group_challenge_status()`. */
export const groupChallengeRowSchema = z.object({
  id: z.string(),
  status: z.enum(["pending", "active", "finished"]),
  other_name: z.string().nullable(),
  other_emoji: z.string().nullable(),
  other_members: z.number().int().nullable(),
  my_score: z.number().int().nullable(),
  other_score: z.number().int().nullable(),
  starts_at: z.string().nullable(),
  ends_at: z.string().nullable(),
  expires_at: z.string(),
});

/** One row of `group_challenge_invitations()`. */
export const challengeInvitationRowSchema = z.object({
  id: z.string(),
  group_name: z.string(),
  group_emoji: z.string().nullable(),
  group_members: z.number().int(),
  from_id: z.string().nullable(),
  from_username: z.string().nullable(),
  from_display_name: z.string().nullable(),
  from_avatar_url: z.string().nullable(),
  expires_at: z.string(),
});

/** One row of `group_week_progress()`. */
export const groupProgressRowSchema = z.object({
  user_id: z.string(),
  username: z.string().nullable(),
  display_name: z.string(),
  avatar_url: z.string().nullable(),
  minutes: z.number().int(),
  is_me: z.boolean(),
});

export const buddyRowSchema = z.object({
  id: z.string(),
  requester_id: z.string(),
  addressee_id: z.string(),
  status: z.enum(["pending", "accepted"]),
  meet_at: z.string().nullable(),
  meet_label: z.string().nullable(),
});

export const sheetRowSchema = z.object({
  id: z.string(),
  owner_id: z.string(),
  title: z.string(),
  subject_label: z.string().nullable(),
  card_count: z.number().int(),
  hidden_at: z.string().nullable(),
  created_at: z.string(),
});

/** One row of `my_duels()`. */
export const duelRowSchema = z.object({
  id: z.string(),
  sheet_id: z.string(),
  sheet_title: z.string().nullable(),
  subject_label: z.string().nullable(),
  other_id: z.string(),
  i_challenged: z.boolean(),
  my_answered: z.number().int(),
  my_score: z.number().int(),
  other_answered: z.number().int(),
  other_score: z.number().int().nullable(),
  created_at: z.string(),
  expires_at: z.string(),
  finished_at: z.string().nullable(),
});

export const duelQuestionRowSchema = z.object({
  position: z.number().int(),
  question: z.string(),
  choices: z.array(z.string()).length(4),
});

/** One row of `weekly_league()`. */
export const leagueRowSchema = leaderboardRowSchema.extend({
  previous_xp: z.number().int(),
  previous_rank: z.number().int(),
});
