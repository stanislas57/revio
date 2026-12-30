import "server-only";
import { z } from "zod";
import { feedSince } from "../domain/feed-window";
import { requireUser } from "@/lib/auth";
import { today as todayInParis } from "@/modules/gamification/domain/streak-display";
import type {
  FeedPage,
  FeedPost,
  Friend,
  FriendRequest,
  LiveFriend,
  PostComment,
  PostPhoto,
} from "../contracts";
import type { PublicUser } from "@/lib/contracts";
import {
  PROFILE_COLUMNS,
  feedInputSchema,
  friendshipRowSchema,
  liveRowSchema,
  postRowSchema,
  reactionRowSchema,
  commentRowSchema,
  profileRowSchema,
  statsRowSchema,
} from "../schemas";
import { toFriend, toPublicUser } from "./mappers";
import { sheetsById } from "./sheets";
import { canAddPhoto } from "../domain/photos";
import { isLive, isOnScreen, LIVE_LOOKBACK_MS } from "../domain/live";

const LIVE_COLUMNS = "last_heartbeat_at, started_at, paused_at, paused_seconds, planned_minutes";

async function loadProfiles(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], ids: string[]) {
  if (ids.length === 0) return new Map<string, z.infer<typeof profileRowSchema>>();
  const { data, error } = await supabase.from("profiles").select(PROFILE_COLUMNS).in("id", ids);
  if (error) throw new Error("Impossible de charger les profils.");
  return new Map(
    profileRowSchema
      .array()
      .parse(data ?? [])
      .map((p) => [p.id, p]),
  );
}

async function liveUserIds(supabase: Awaited<ReturnType<typeof requireUser>>["supabase"], ids: string[]) {
  if (ids.length === 0) return [];
  const since = new Date(Date.now() - LIVE_LOOKBACK_MS).toISOString();
  const { data, error } = await supabase
    .from("study_sessions")
    .select(`user_id, ${LIVE_COLUMNS}`)
    .in("user_id", ids)
    .eq("status", "in_progress")
    .eq("visibility", "friends")
    .gte("last_heartbeat_at", since);
  if (error) throw new Error("Impossible de charger les amis en révision.");
  const now = Date.now();
  return liveRowSchema
    .omit({ id: true })
    .array()
    .parse(data ?? [])
    .filter((r) => isLive(r, now))
    .map((r) => r.user_id);
}

/** Accepted friends with level, streak and live status. */
export async function listFriends(): Promise<Friend[]> {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase.from("friendships").select("*").eq("status", "accepted");
  if (error) throw new Error("Impossible de charger tes amis.");
  const rows = friendshipRowSchema.array().parse(data ?? []);
  const otherId = (r: (typeof rows)[number]) =>
    r.requester_id === user.id ? r.addressee_id : r.requester_id;
  const ids = rows.map(otherId);
  if (ids.length === 0) return [];

  const [profiles, statsRes, live] = await Promise.all([
    loadProfiles(supabase, ids),
    supabase
      .from("user_stats")
      .select("user_id, total_xp, current_streak, last_validated_on")
      .in("user_id", ids),
    liveUserIds(supabase, ids),
  ]);
  if (statsRes.error) throw new Error("Impossible de charger les statistiques.");
  const stats = new Map(
    statsRowSchema
      .array()
      .parse(statsRes.data ?? [])
      .map((s) => [s.user_id, s]),
  );
  const liveSet = new Set(live);
  const today = todayInParis();

  return rows.flatMap((r) => {
    const profile = profiles.get(otherId(r));
    if (!profile) return [];
    return [
      toFriend({
        friendshipId: r.id,
        since: r.responded_at ?? r.created_at,
        profile,
        stats: stats.get(profile.id),
        studyingNow: liveSet.has(profile.id),
        today,
      }),
    ];
  });
}

/** Pending requests received and sent by the caller. */
export async function listFriendRequests(): Promise<FriendRequest[]> {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("friendships")
    .select("*")
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Impossible de charger les demandes.");
  const rows = friendshipRowSchema.array().parse(data ?? []);
  const otherId = (r: (typeof rows)[number]) =>
    r.requester_id === user.id ? r.addressee_id : r.requester_id;
  const profiles = await loadProfiles(supabase, rows.map(otherId));
  return rows.flatMap((r) => {
    const profile = profiles.get(otherId(r));
    if (!profile) return [];
    return [
      {
        id: r.id,
        direction: r.addressee_id === user.id ? ("incoming" as const) : ("outgoing" as const),
        user: toPublicUser(profile),
        createdAt: r.created_at,
      },
    ];
  });
}

/**
 * Friends currently in a shared session: on screen (heartbeat within 3 min), or in a planned session whose end has not
 * passed, the phone maybe locked (D-140). Joining still needs the session on screen.
 */
export async function getLiveFriends(): Promise<LiveFriend[]> {
  const { supabase, user } = await requireUser();
  const since = new Date(Date.now() - LIVE_LOOKBACK_MS).toISOString();
  const { data, error } = await supabase
    .from("study_sessions")
    .select(`id, user_id, ${LIVE_COLUMNS}`)
    .neq("user_id", user.id)
    .eq("status", "in_progress")
    .eq("visibility", "friends")
    .gte("last_heartbeat_at", since)
    .order("started_at", { ascending: true });
  if (error) throw new Error("Impossible de charger les amis en révision.");
  const now = Date.now();
  const rows = liveRowSchema
    .array()
    .parse(data ?? [])
    .filter((r) => isLive(r, now));
  const profiles = await loadProfiles(
    supabase,
    rows.map((r) => r.user_id),
  );
  // Whether each friend accepts to be joined (their setting is private: one yes/no per friend).
  const joinable = new Map(
    await Promise.all(
      [...new Set(rows.map((r) => r.user_id))].map(async (id) => {
        const answer = await supabase.rpc("accepts_join", { p_user: id });
        return [id, answer.data === true] as const;
      }),
    ),
  );
  const serverNow = new Date().toISOString();
  return rows.flatMap((r) => {
    const profile = profiles.get(r.user_id);
    if (!profile) return [];
    return [
      {
        user: toPublicUser(profile),
        sessionId: r.id,
        status: r.paused_at ? ("paused" as const) : ("running" as const),
        startedAt: r.started_at,
        pausedAt: r.paused_at,
        pausedSeconds: r.paused_seconds,
        // D-16: friends never see a subject (private table); only posts may carry it, with opt-in.
        subjectName: null,
        // A locked phone is not on screen: joining it would be refused (D-19), so it is not offered.
        canJoin: joinable.get(r.user_id) === true && isOnScreen(r, now),
        serverNow,
      },
    ];
  });
}

/** Posts of the caller and their friends (RLS decides), newest first. */
const photoRowSchema = z.object({
  post_id: z.string(),
  caption: z.string().nullable(),
  expires_at: z.string(),
});

/**
 * The photos of a page of posts (never the pictures: those are served one by one). Expired photos are purged first.
 * A photo is an extra: if the table cannot be read (migration not applied yet), the feed still opens without them and
 * offers none (null).
 */
async function loadPhotos(
  supabase: Awaited<ReturnType<typeof requireUser>>["supabase"],
  postIds: string[],
): Promise<Map<string, PostPhoto> | null> {
  const out = new Map<string, PostPhoto>();
  if (postIds.length === 0) return out;
  await supabase.rpc("purge_expired_post_photos");
  const { data, error } = await supabase
    .from("post_photos")
    .select("post_id, caption, expires_at")
    .in("post_id", postIds);
  if (error) {
    console.error("[feed] read post_photos failed:", error.code, error.message);
    return null;
  }
  for (const p of photoRowSchema.array().parse(data ?? [])) {
    out.set(p.post_id, { caption: p.caption, expiresAt: p.expires_at });
  }
  return out;
}

export async function getFeed(input: { cursor?: string; limit?: number } = {}): Promise<FeedPage> {
  const parsed = feedInputSchema.safeParse(input);
  const limit = parsed.success ? (parsed.data.limit ?? 20) : 20;
  const cursor = parsed.success ? parsed.data.cursor : undefined;
  const { supabase, user } = await requireUser();

  let query = supabase
    .from("posts")
    .select("id, user_id, type, sheet_id, subject_name, duration_minutes, earned_xp, streak_days, created_at")
    // Only the last 24 hours (D-125): older posts leave the feed to make room for the new ones.
    .gt("created_at", feedSince(new Date()))
    .order("created_at", { ascending: false })
    .limit(limit + 1);
  if (cursor && !Number.isNaN(Date.parse(cursor))) query = query.lt("created_at", cursor);

  const { data, error } = await query;
  if (error) throw new Error("Impossible de charger le fil.");
  const rows = postRowSchema.array().parse(data ?? []);
  const page = rows.slice(0, limit);
  const profiles = await loadProfiles(supabase, [...new Set(page.map((r) => r.user_id))]);

  // Reactions and comments in separate queries (RLS: only those the caller may read).
  const pageIds = page.map((r) => r.id);
  const reactionsByPost = new Map<string, z.infer<typeof reactionRowSchema>[]>();
  const commentsByPost = new Map<string, z.infer<typeof commentRowSchema>[]>();
  if (page.length > 0) {
    const [reactions, comments] = await Promise.all([
      supabase.from("post_reactions").select("post_id, user_id, kind").in("post_id", pageIds),
      supabase
        .from("post_comments")
        .select("id, post_id, user_id, body, hidden_at, created_at")
        .in("post_id", pageIds)
        .order("created_at", { ascending: true }),
    ]);
    if (reactions.error) throw new Error("Impossible de charger les réactions.");
    if (comments.error) throw new Error("Impossible de charger les commentaires.");
    for (const r of reactionRowSchema.array().parse(reactions.data ?? [])) {
      reactionsByPost.set(r.post_id, [...(reactionsByPost.get(r.post_id) ?? []), r]);
    }
    for (const c of commentRowSchema.array().parse(comments.data ?? [])) {
      commentsByPost.set(c.post_id, [...(commentsByPost.get(c.post_id) ?? []), c]);
    }
  }
  const photosByPost = await loadPhotos(supabase, pageIds);
  const writers = await loadProfiles(supabase, [
    ...new Set([...commentsByPost.values()].flat().map((c) => c.user_id)),
  ]);

  // A sheet the caller may not read (reported, hidden) takes its post out of their feed.
  const sheets = await sheetsById(
    supabase,
    user.id,
    page.flatMap((r) => r.sheet_id ?? []),
  );

  const posts = page.flatMap((r): FeedPost[] => {
    const author = profiles.get(r.user_id);
    const sheet = r.sheet_id ? sheets.get(r.sheet_id) : undefined;
    if (!author || (r.type === "sheet_shared" && !sheet)) return [];
    const reactions = reactionsByPost.get(r.id) ?? [];
    const state = (kind: "bravo" | "bolt" | "heart") => {
      const of = reactions.filter((x) => x.kind === kind);
      return { reactionsCount: of.length, hasReacted: of.some((x) => x.user_id === user.id) };
    };
    const comments = (commentsByPost.get(r.id) ?? []).flatMap((c): PostComment[] => {
      const writer = writers.get(c.user_id);
      if (!writer) return [];
      const isMine = c.user_id === user.id;
      return [
        {
          id: c.id,
          author: toPublicUser(writer),
          body: c.body,
          createdAt: c.created_at,
          isMine,
          canDelete: isMine || r.user_id === user.id,
          hidden: c.hidden_at !== null,
        },
      ];
    });
    return [
      {
        id: r.id,
        type: r.type,
        author: toPublicUser(author),
        isMine: r.user_id === user.id,
        createdAt: r.created_at,
        photo: photosByPost?.get(r.id) ?? null,
        canAddPhoto:
          photosByPost !== null &&
          r.user_id === user.id &&
          r.type === "study_session_completed" &&
          !photosByPost.has(r.id) &&
          canAddPhoto(r.created_at),
        subjectName: r.subject_name,
        durationMinutes: r.duration_minutes,
        earnedXp: r.earned_xp,
        streakDays: r.streak_days,
        ...state("bravo"),
        sheet,
        extras: { bolt: state("bolt"), heart: state("heart"), comments },
      },
    ];
  });
  return { posts, nextCursor: rows.length > limit ? (page.at(-1)?.created_at ?? null) : null };
}

/** People the caller blocked, so that they can be unblocked. */
export async function listBlockedUsers(): Promise<PublicUser[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase
    .from("user_blocks")
    .select("blocked_id")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Impossible de charger les personnes bloquées.");
  const ids = z
    .array(z.object({ blocked_id: z.string() }))
    .parse(data ?? [])
    .map((r) => r.blocked_id);
  const profiles = await loadProfiles(supabase, ids);
  return ids.flatMap((id) => {
    const profile = profiles.get(id);
    return profile ? [toPublicUser(profile)] : [];
  });
}

/**
 * Why a photo can, or cannot, be added on the summary of one's own session (D-109). Before, the summary just showed
 * nothing when it could not; now it says why, so a person is never left looking for a missing button.
 * - ready: the post of this session is there, less than 30 minutes old, without a photo yet;
 * - private: the session was not shared with friends, so it published nothing;
 * - not-posted: shared, but « Publier mes séances dans le fil » is off (or too short to publish);
 * - expired: published more than 30 minutes ago;
 * - added: it already has its photo;
 * - unavailable: the photos could not be read (e.g. the database is not up to date).
 */
export type PhotoState =
  | { state: "ready"; postId: string }
  | { state: "private" | "not-posted" | "expired" | "added" | "unavailable" };

export async function getPhotoState(sessionId: string): Promise<PhotoState> {
  if (!z.uuid().safeParse(sessionId).success) return { state: "unavailable" };
  const { supabase, user } = await requireUser();
  const [posts, session] = await Promise.all([
    supabase
      .from("posts")
      .select("id, created_at")
      .eq("study_session_id", sessionId)
      .eq("user_id", user.id)
      .eq("type", "study_session_completed")
      .limit(1),
    supabase.from("study_sessions").select("visibility").eq("id", sessionId).eq("user_id", user.id).limit(1),
  ]);
  if (posts.error) return { state: "unavailable" };
  const post = posts.data?.[0];
  if (!post)
    return session.data?.[0]?.visibility === "private" ? { state: "private" } : { state: "not-posted" };
  if (!canAddPhoto(String(post.created_at))) return { state: "expired" };
  const photo = await supabase.from("post_photos").select("post_id").eq("post_id", post.id).limit(1);
  if (photo.error) return { state: "unavailable" };
  if ((photo.data?.length ?? 0) > 0) return { state: "added" };
  return { state: "ready", postId: String(post.id) };
}
