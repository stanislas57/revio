import { cn } from "@/lib/utils";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { formatMinutes } from "@/modules/focus/domain/format";
import { STREAK_MILESTONES } from "@/modules/gamification/domain/levels";
import type { FeedPost } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { CommentThread } from "./comment-thread";
import { PostVisual } from "./post-visual";
import { ReactionButton } from "./reaction-button";
import { ReactionKindButton } from "./reaction-kind-button";
import { SheetPostCard } from "./sheet-post-card";

const rtf = new Intl.RelativeTimeFormat("fr-FR", { numeric: "auto" });

/** « il y a 2 h », « hier »: the age of the post, read when the page is built. */
function ago(iso: string, now = Date.now()): string {
  const minutes = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 1) return "à l'instant";
  if (minutes < 60) return rtf.format(-minutes, "minute");
  const hours = Math.round(minutes / 60);
  if (hours < 24) return rtf.format(-hours, "hour");
  return rtf.format(-Math.round(hours / 24), "day");
}

/** The Revio gradients a post picture takes, chosen from its id (stable from one visit to the next). */
const GRADIENTS = [
  "bg-[linear-gradient(160deg,#7b2ff7,#5b1bc4_55%,#332a8f)]",
  "bg-[linear-gradient(150deg,#c2187a_0%,#7b2ff7_52%,#2f5bd8_100%)]",
  "bg-[linear-gradient(135deg,#7b2ff7,#a322d0_55%,#c0157a)]",
  "bg-[linear-gradient(160deg,#2f5bd8,#5b1bc4)]",
] as const;

function gradientOf(id: string): string {
  let n = 0;
  for (const c of id) n = (n * 31 + c.charCodeAt(0)) % 997;
  return GRADIENTS[n % GRADIENTS.length]!;
}

/**
 * One feed post in the « publication » format (D-108), never with a grade: the author and when, a square picture in a
 * Revio gradient (the subject's emoji, the duration, the XP; a streak milestone shows the flame), then the bravo (a
 * double tap on the picture sends it too), the lightning, the heart and the comments, and the caption.
 * A post given its own `onToggle` (sample data) has the bravo only.
 */
export function FeedCard({
  post,
  onToggle,
}: {
  post: FeedPost;
  onToggle?: React.ComponentProps<typeof ReactionButton>["onToggle"];
}) {
  const name = post.isMine ? "Toi" : userLabel(post.author);
  const milestone = STREAK_MILESTONES.includes(post.streakDays);
  const when = ago(post.createdAt);
  const extras = !onToggle && post.extras && (
    <>
      <ReactionKindButton
        postId={post.id}
        kind="bolt"
        count={post.extras.bolt.reactionsCount}
        reacted={post.extras.bolt.hasReacted}
      />
      <ReactionKindButton
        postId={post.id}
        kind="heart"
        count={post.extras.heart.reactionsCount}
        reacted={post.extras.heart.hasReacted}
      />
      <CommentThread postId={post.id} comments={post.extras.comments} />
    </>
  );

  if (post.sheet) {
    return (
      <SheetPostCard post={post} sheet={post.sheet} when={when}>
        {!post.isMine && (
          <ReactionButton
            postId={post.id}
            count={post.reactionsCount}
            reacted={post.hasReacted}
            onToggle={onToggle}
          />
        )}
        {post.isMine && post.reactionsCount > 0 && (
          <p className="text-sm text-revio-text-readable">
            {post.reactionsCount} bravo{post.reactionsCount > 1 ? "s" : ""} reçu
            {post.reactionsCount > 1 ? "s" : ""}
          </p>
        )}
        {extras}
      </SheetPostCard>
    );
  }

  return (
    <article className="overflow-hidden rounded-[28px] bg-card text-left shadow-[0_18px_40px_-28px_rgb(51_42_143/0.6)] ring-1 ring-revio-lilac-line dark:ring-white/10">
      <header className="flex items-center gap-3 p-3">
        <span
          aria-hidden
          className={cn(
            "shrink-0 rounded-full p-[2px]",
            post.isMine ? "bg-revio-lime" : "bg-[conic-gradient(#c6f432,#ffaedb,#a9c6ff,#7b2ff7,#c6f432)]",
          )}
        >
          <span className="block rounded-full bg-card p-[2px]">
            <span className="grid size-9 place-items-center rounded-full bg-primary font-heading text-xs font-black text-primary-foreground">
              {initials(post.author)}
            </span>
          </span>
        </span>
        <div className="min-w-0 grow">
          <p className="truncate font-heading text-sm font-bold">{name}</p>
          <p className="text-xs text-revio-text-readable">
            Séance Focus · <time dateTime={post.createdAt}>{when}</time>
          </p>
        </div>
        {post.streakDays > 1 && (
          <span className="shrink-0 rounded-full bg-[#ffe3f2] px-2 py-0.5 font-heading text-xs font-black text-[#9c0f62]">
            <span aria-hidden>🔥 </span>
            {post.streakDays} j<span className="sr-only">ours de série</span>
          </span>
        )}
      </header>

      <PostVisual canCheer={!post.isMine && !onToggle}>
        <div
          className={cn(
            "relative flex aspect-[4/3] flex-col items-center justify-center overflow-hidden text-white",
            gradientOf(post.id),
          )}
        >
          <span
            aria-hidden
            className="pointer-events-none absolute -top-12 -right-10 size-40 rounded-full bg-revio-lime/20"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -bottom-14 -left-10 size-44 rounded-full bg-white/10"
          />
          <span aria-hidden className="relative text-6xl drop-shadow-[0_10px_14px_rgb(0_0_0/0.3)]">
            {milestone ? "🔥" : post.subjectName ? subjectEmoji(post.subjectName) : "📚"}
          </span>
          <strong className="relative mt-1 font-heading text-[44px] leading-none font-black tabular-nums">
            {formatMinutes(post.durationMinutes)}
          </strong>
          <span className="relative mt-1 px-4 text-center font-heading text-base font-bold text-[#e6e0ff]">
            {milestone ? `${post.streakDays} jours de série !` : (post.subjectName ?? "Séance terminée")}
          </span>
          <span className="relative mt-3 rounded-full bg-revio-lime px-3 py-1 font-heading text-sm font-black text-revio-midnight">
            +{post.earnedXp} XP
          </span>
        </div>
      </PostVisual>

      <footer className="flex flex-wrap items-center gap-2 px-3 pt-3">
        {!post.isMine && (
          <ReactionButton
            postId={post.id}
            count={post.reactionsCount}
            reacted={post.hasReacted}
            onToggle={onToggle}
          />
        )}
        {extras}
      </footer>
      <div className="space-y-1 px-4 pt-2 pb-4 text-sm">
        {post.isMine && post.reactionsCount > 0 && (
          <p className="font-heading font-bold">
            {post.reactionsCount} bravo{post.reactionsCount > 1 ? "s" : ""} reçu
            {post.reactionsCount > 1 ? "s" : ""}
          </p>
        )}
        <p>
          <span className="font-bold">{post.isMine ? "Tu" : name}</span>{" "}
          {post.isMine ? "as terminé" : "a terminé"} {formatMinutes(post.durationMinutes)}
          {post.subjectName && <> de {post.subjectName}</>}
          {milestone ? (
            <> : nouveau palier de {post.streakDays} jours, envoie un bravo !</>
          ) : (
            post.streakDays > 1 && <> · série de {post.streakDays} jours</>
          )}
        </p>
      </div>
    </article>
  );
}
