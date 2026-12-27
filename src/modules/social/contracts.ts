/** Social contracts (see API_CONTRACTS.md, section 4). Types only. Never any grade here. */

import type { IsoDateTime, PublicUser, Uuid } from "@/lib/contracts";
import type { GroupEmoji } from "./domain/groups";

export type Relation = "self" | "none" | "outgoing_pending" | "incoming_pending" | "friends";

export type UserSearchResult = PublicUser & { relation: Relation; friendshipId: Uuid | null };

export type FriendRequest = {
  /** friendshipId */
  id: Uuid;
  direction: "incoming" | "outgoing";
  /** The other person. */
  user: PublicUser;
  createdAt: IsoDateTime;
};

export type LevelBadge = { number: number; name: string };

export type Friend = {
  friendshipId: Uuid;
  user: PublicUser;
  since: IsoDateTime;
  level: LevelBadge;
  streakDays: number;
  studyingNow: boolean;
};

export type SocialProfile = PublicUser & {
  relation: Relation;
  /** Game data is visible only to the user and their friends (zeros otherwise). */
  level: LevelBadge;
  totalXp: number;
  streak: { currentDays: number; recordDays: number };
  totalStudyMinutes: number;
  friendsCount: number;
};

export type PostType = "study_session_completed" | "sheet_shared";

export type FeedPost = {
  id: Uuid;
  type: PostType;
  author: PublicUser;
  isMine: boolean;
  createdAt: IsoDateTime;
  /** null when the author does not share the subject. */
  subjectName: string | null;
  durationMinutes: number;
  earnedXp: number;
  streakDays: number;
  /** Bravos. */
  reactionsCount: number;
  hasReacted: boolean;
  /** Absent on sample data. */
  extras?: PostExtras;
  /** Only on a `sheet_shared` post. */
  sheet?: SheetSummary;
  /** The end-of-session photo while it lives (D-109); the picture itself is served by /social/photo/<post id>. */
  photo?: PostPhoto | null;
  /** On one's own session post: a photo can still be added (the 30 minutes after the session). */
  canAddPhoto?: boolean;
};

export type PostPhoto = { caption: string | null; expiresAt: IsoDateTime };

export type ReactionKind = "bravo" | "bolt" | "heart";

export type PostComment = {
  id: Uuid;
  author: PublicUser;
  body: string;
  createdAt: IsoDateTime;
  isMine: boolean;
  /** The author of the comment, or of the post. */
  canDelete: boolean;
  /** Hidden by reports: only its author still reads it. */
  hidden: boolean;
};

export type PostExtras = {
  bolt: ReactionState;
  heart: ReactionState;
  /** Oldest first. */
  comments: PostComment[];
};

export type ReportReason = "insult" | "harassment" | "personal_info" | "other";

export type FeedPage = { posts: FeedPost[]; nextCursor: string | null };

export type ReactionState = { reactionsCount: number; hasReacted: boolean };

export type LiveFriend = {
  user: PublicUser;
  sessionId: Uuid;
  status: "running" | "paused";
  startedAt: IsoDateTime;
  pausedAt: IsoDateTime | null;
  pausedSeconds: number;
  subjectName: string | null;
  /** The friend accepts to be joined. Absent on sample data. */
  canJoin?: boolean;
  serverNow: IsoDateTime;
};

/** Internal notification (S-21). Never carries a grade, a subject, a duration or the text of a comment. */
export type NotificationKind =
  | "friend_request"
  | "friend_accepted"
  | "post_reaction"
  | "post_comment"
  | "session_joined"
  | "group_invite"
  | "buddy_request"
  | "buddy_accepted"
  | "duel_request"
  | "duel_finished"
  | "buddy_cheer"
  | "group_challenge";

export type NotificationItem = {
  id: string;
  kind: NotificationKind;
  actor: PublicUser;
  createdAt: string;
  read: boolean;
  /** The emoji of a buddy cheer (D-95), null otherwise. */
  cheer?: string | null;
};

export type NotificationPrefs = {
  friendRequests: boolean;
  friendAccepted: boolean;
  reactions: boolean;
  comments: boolean;
};

export type GroupMember = {
  user: PublicUser;
  /** Minutes published in the feed this week. */
  minutes: number;
  isMe: boolean;
};

export type StudyGroup = {
  id: Uuid;
  name: string;
  /** From a closed list (GROUP_EMOJIS); null = the default icon. */
  emoji: GroupEmoji | null;
  goalMinutes: number;
  status: "member" | "invited";
  isOwner: boolean;
  invitedBy: PublicUser | null;
  /** Empty while only invited. Most minutes first. */
  members: GroupMember[];
  /** People invited who have not answered. */
  invited: PublicUser[];
  /** The last messages of the discussion, oldest first (members only; empty while invited). */
  messages: GroupMessage[];
  /** The challenge with another group: waiting, running or over for less than 7 days (members only). */
  challenge: GroupChallenge | null;
};

/** What a group sees of the other one: never a member's name. */
export type ChallengeGroup = { name: string; emoji: GroupEmoji | null; members: number };

export type GroupChallenge = {
  id: Uuid;
  status: "pending" | "active" | "finished";
  /** Null while the invitation waits (the other group is not chosen yet). */
  other: ChallengeGroup | null;
  /** Average published minutes per member since the start (null while waiting). */
  myScore: number | null;
  otherScore: number | null;
  /** « Fin dans 3 j », computed on the server; null unless running. */
  endsIn: string | null;
  endsAt: IsoDateTime | null;
  expiresAt: IsoDateTime;
};

/** A challenge sent to the caller by a friend who owns a group. */
export type ChallengeInvitation = {
  id: Uuid;
  group: ChallengeGroup;
  from: PublicUser | null;
  expiresAt: IsoDateTime;
};

export type GroupMessage = {
  id: Uuid;
  author: PublicUser;
  body: string;
  createdAt: IsoDateTime;
  /** « il y a 5 minutes », computed on the server. */
  ago: string;
  isMine: boolean;
  /** The author, or the owner of the group. */
  canDelete: boolean;
  /** Hidden by reports: only its author still reads it. */
  hidden: boolean;
};

export type BuddyState = {
  me: PublicUser;
  active: {
    id: Uuid;
    partner: PublicUser;
    streakDays: number;
    /** Already worded in the caller's time zone; null once it is past. */
    meeting: { when: string; label: string | null } | null;
    /** « Défi du jour à deux » (D-95): each one's minutes today, capped at the goal; null if it could not be read. */
    today: { mine: number; partner: number; goal: number } | null;
  } | null;
  proposals: { id: Uuid; user: PublicUser; incoming: boolean }[];
};

export type SheetSummary = {
  id: Uuid;
  author: PublicUser;
  isMine: boolean;
  title: string;
  /** Typed by the author, never read from their private subjects. */
  subjectLabel: string | null;
  cardCount: number;
  /** Friends who went through it. A number only. */
  reviews: number;
  reviewedByMe: boolean;
  /** Hidden by reports: only its author still sees it. */
  hidden: boolean;
  createdAt: IsoDateTime;
};

export type SheetDetail = SheetSummary & { cards: { position: number; front: string; back: string }[] };

export type Duel = {
  id: Uuid;
  sheetId: Uuid;
  /** The sheet's subject, or its title. */
  title: string;
  other: PublicUser;
  iChallenged: boolean;
  myAnswered: number;
  myScore: number;
  otherAnswered: number;
  /** null until the caller has answered every question. */
  otherScore: number | null;
  createdAt: IsoDateTime;
  expiresAt: IsoDateTime;
  finishedAt: IsoDateTime | null;
};

/** Never carries the right choice. */
export type DuelQuestion = { position: number; question: string; choices: string[] };

export type League = {
  participation: "in" | "out";
  /** null when the caller left the board. */
  tier: "Bronze" | "Argent" | "Or" | null;
  /** « Fin dans 2 j », already worded. */
  ends: string;
  entries: (import("@/modules/gamification/contracts").LeaderboardEntry & {
    /** Places gained since last week, null when there is nothing to show. */
    gained: number | null;
  })[];
};
