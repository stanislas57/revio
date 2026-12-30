import { cn } from "@/lib/utils";
import { subjectEmoji } from "@/modules/academic/domain/subject-look";
import { formatMinutes } from "@/modules/focus/domain/format";
import { STREAK_MILESTONES } from "@/modules/gamification/domain/levels";
import type { FeedPost } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { photoTimeLeft } from "../domain/photos";
import { CommentThread } from "./comment-thread";
import { PhotoComposer } from "./photo-composer";
import { PostPhotoMenu } from "./post-photo-menu";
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
  "bg-[linear-gradient(160deg,#137c58,#0d6150_55%,#0b4c46)]",
  "bg-[linear-gradient(150deg,#137c58_0%,#137c58_52%,#14806b_100%)]",
  "bg-[linear-gradient(135deg,#137c58,#14806b_55%,#0d6150)]",
  "bg-[linear-gradient(160deg,#14806b,#0d6150)]",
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

  // One's own session, without a photo: a small card (D-139). The feed is first for the friends' sessions.
  if (post.isMine && !post.photo) {
    return (
      <article className="space-y-3 rounded-[24px] bg-card p-3 text-left ring-1 ring-revio-lilac-line dark:ring-white/10">
        <header className="flex items-center gap-3">
          <span
            aria-hidden
            className="grid size-10 shrink-0 place-items-center rounded-full bg-primary font-heading text-xs font-black text-primary-foreground ring-2 ring-revio-lime"
          >
            {initials(post.author)}
          </span>
          <div className="min-w-0 grow">
            <p className="font-heading text-sm">
              <strong>Toi</strong> · {formatMinutes(post.durationMinutes)}
              {post.subjectName && <> de {post.subjectName}</>}{" "}
              <span className="ml-1 rounded-full bg-revio-lime px-2 py-0.5 text-xs font-black text-revio-midnight">
                +{post.earnedXp} XP
              </span>
            </p>
            <p className="text-xs text-revio-text-readable">
              <time dateTime={post.createdAt}>{when}</time>
              {post.reactionsCount > 0 &&
                ` · ${post.reactionsCount} bravo${post.reactionsCount > 1 ? "s" : ""} reçu${post.reactionsCount > 1 ? "s" : ""}`}
              {post.streakDays > 1 && ` · 🔥 ${post.streakDays} jours de série`}
            </p>
          </div>
        </header>
        <p className="sr-only">
          Tu as terminé {formatMinutes(post.durationMinutes)}
          {post.subjectName && <> de {post.subjectName}</>}
        </p>
        {extras && <div className="flex flex-wrap items-center gap-2">{extras}</div>}
        {post.canAddPhoto && !onToggle && <PhotoComposer postId={post.id} compact />}
      </article>
    );
  }

  return (
    <article className="overflow-hidden rounded-[28px] bg-card text-left shadow-[0_18px_40px_-28px_rgb(11_76_70/0.6)] ring-1 ring-revio-lilac-line dark:ring-white/10">
      <header className="flex items-center gap-3 p-3">
        <span
          aria-hidden
          className={cn(
            "shrink-0 rounded-full p-[2px]",
            post.isMine ? "bg-revio-lime" : "bg-[conic-gradient(#aef368,#bfe3d7,#a9e3d0,#137c58,#aef368)]",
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
          <span className="shrink-0 rounded-full bg-[#e3f2ed] px-2 py-0.5 font-heading text-xs font-black text-[#0b4c46]">
            <span aria-hidden>🔥 </span>
            {post.streakDays} j<span className="sr-only">ours de série</span>
          </span>
        )}
      </header>

      {post.photo ? (
        <div className="relative">
          <PostVisual canCheer={!post.isMine && !onToggle}>
            {/* eslint-disable-next-line @next/next/no-img-element -- private picture served after an RLS check, never cached by a CDN */}
            <img
              src={`/social/photo/${post.id}`}
              alt={post.isMine ? "Ta photo de fin de séance" : `Photo de fin de séance de ${name}`}
              loading="lazy"
              className="aspect-[4/3] w-full bg-revio-lilac-line object-cover"
            />
            <span className="absolute bottom-3 left-3 flex items-center gap-1.5 rounded-full bg-black/55 px-3 py-1 font-heading text-sm font-bold text-white backdrop-blur">
              <span aria-hidden>{post.subjectName ? subjectEmoji(post.subjectName) : "📚"}</span>
              {formatMinutes(post.durationMinutes)}
              <span className="rounded-full bg-revio-lime px-2 text-xs font-black text-revio-midnight">
                +{post.earnedXp} XP
              </span>
            </span>
          </PostVisual>
          <span className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-semibold text-white backdrop-blur">
            <span aria-hidden>⏳ </span>
            <span className="sr-only">Photo visible </span>
            {photoTimeLeft(post.photo.expiresAt)}
          </span>
          {!onToggle && (
            <span className="absolute top-2 right-2">
              <PostPhotoMenu postId={post.id} isMine={post.isMine} authorName={name} />
            </span>
          )}
        </div>
      ) : (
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
            <span className="relative mt-1 px-4 text-center font-heading text-base font-bold text-[#d9f0e9]">
              {milestone ? `${post.streakDays} jours de série !` : (post.subjectName ?? "Séance terminée")}
            </span>
            <span className="relative mt-3 rounded-full bg-revio-lime px-3 py-1 font-heading text-sm font-black text-revio-midnight">
              +{post.earnedXp} XP
            </span>
          </div>
        </PostVisual>
      )}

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
        {post.photo?.caption && (
          <p className="break-words">
            <span className="font-bold">{post.isMine ? "Toi" : name}</span> {post.photo.caption}
          </p>
        )}
        <p className={cn(post.photo?.caption && "text-revio-text-readable")}>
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
      {post.canAddPhoto && !onToggle && (
        <PhotoComposer postId={post.id} className="mx-3 mb-3 rounded-[22px]" />
      )}
    </article>
  );
}
