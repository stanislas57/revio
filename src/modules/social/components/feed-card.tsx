import { cn } from "@/lib/utils";
import { formatMinutes } from "@/modules/focus/domain/format";
import { STREAK_MILESTONES } from "@/modules/gamification/domain/levels";
import type { FeedPost } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { bigDuration } from "../domain/big-duration";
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
  const extrasFor = (quiet: boolean) =>
    !onToggle &&
    post.extras && (
      <>
        <ReactionKindButton
          postId={post.id}
          kind="bolt"
          count={post.extras.bolt.reactionsCount}
          reacted={post.extras.bolt.hasReacted}
          quiet={quiet}
        />
        <ReactionKindButton
          postId={post.id}
          kind="heart"
          count={post.extras.heart.reactionsCount}
          reacted={post.extras.heart.hasReacted}
          quiet={quiet}
        />
        <CommentThread postId={post.id} comments={post.extras.comments} quiet={quiet} />
      </>
    );
  const extras = extrasFor(false);
  const quietExtras = extrasFor(true);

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
        {quietExtras && <div className="flex flex-wrap items-center gap-1">{quietExtras}</div>}
        {post.canAddPhoto && !onToggle && <PhotoComposer postId={post.id} compact />}
      </article>
    );
  }

  const subjectLine = milestone ? `Palier de ${post.streakDays} jours` : (post.subjectName ?? "Séance libre");
  // D-147: the magazine look of the feed. The duration big and thin in a corner, the subject in small capitals
  // at the bottom, the streak in an outlined pill; the same words are read out in the caption below.
  const overlay = (
    <>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgb(0_0_0/0.28)_0%,transparent_30%,transparent_55%,rgb(0_0_0/0.62)_100%)]"
      />
      <span aria-hidden className="pointer-events-none absolute top-4 right-4 text-right text-white">
        <span className="block text-[52px] leading-none font-extralight tracking-[-0.04em] tabular-nums">
          {bigDuration(post.durationMinutes)}
        </span>
        <span className="mt-1 block text-[10px] font-medium tracking-[0.16em] uppercase opacity-80">
          de révision
        </span>
      </span>
      <span
        aria-hidden
        className="pointer-events-none absolute inset-x-4 bottom-4 flex items-end justify-between gap-3 text-white"
      >
        <span className="min-w-0">
          <span className="block truncate text-[11px] font-medium tracking-[0.16em] uppercase opacity-85">
            {subjectLine}
          </span>
          <span className="mt-1 block text-xl font-medium tracking-tight">Séance terminée</span>
        </span>
        {post.streakDays > 1 && (
          <span className="shrink-0 rounded-full border border-white/45 px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap">
            Série · {post.streakDays} j
          </span>
        )}
      </span>
    </>
  );

  return (
    <article className="text-left">
      <header className="flex items-center gap-3 px-1 pb-3">
        <span
          aria-hidden
          className={cn(
            "shrink-0 rounded-full p-[1.5px]",
            post.isMine ? "bg-revio-lime" : "bg-[linear-gradient(140deg,#c9f27a,#2e9a7c)]",
          )}
        >
          <span className="block rounded-full bg-card p-[2px]">
            <span className="grid size-8 place-items-center rounded-full bg-[#1d6b58] text-[11px] font-semibold tracking-wide text-white">
              {initials(post.author)}
            </span>
          </span>
        </span>
        <div className="min-w-0 grow">
          <p className="truncate text-sm font-semibold">{name}</p>
          <p className="text-xs text-muted-foreground">
            Séance Focus · <time dateTime={post.createdAt}>{when}</time>
            {post.streakDays > 1 && <span className="sr-only"> · {post.streakDays} jours de série</span>}
          </p>
        </div>
        {post.photo && !onToggle && <PostPhotoMenu postId={post.id} isMine={post.isMine} authorName={name} />}
      </header>

      {post.photo ? (
        <div className="relative overflow-hidden rounded-[22px]">
          <PostVisual canLike={!onToggle && Boolean(post.extras)}>
            {/* eslint-disable-next-line @next/next/no-img-element -- private picture served after an RLS check, never cached by a CDN */}
            <img
              src={`/social/photo/${post.id}`}
              alt={post.isMine ? "Ta photo de fin de séance" : `Photo de fin de séance de ${name}`}
              loading="lazy"
              className="aspect-[4/5] max-h-[34rem] w-full bg-muted object-cover lg:max-h-[30rem]"
            />
            {overlay}
          </PostVisual>
          <span className="absolute top-4 left-4 rounded-full bg-black/40 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur">
            <span className="sr-only">Photo visible </span>
            {photoTimeLeft(post.photo.expiresAt)}
          </span>
        </div>
      ) : (
        <div className="relative overflow-hidden rounded-[22px]">
          <PostVisual canLike={!onToggle && Boolean(post.extras)}>
            <div
              aria-hidden
              className="aspect-[5/4] max-h-[22rem] w-full bg-[radial-gradient(120%_90%_at_20%_10%,#2a8f74,#0d3d35_55%,#081f1c)]"
            />
            {overlay}
          </PostVisual>
        </div>
      )}

      <footer className="flex flex-wrap items-center gap-1 pt-2">
        {!post.isMine && (
          <ReactionButton
            postId={post.id}
            count={post.reactionsCount}
            reacted={post.hasReacted}
            onToggle={onToggle}
            quiet
          />
        )}
        {quietExtras}
        <span className="ml-auto pr-1 text-xs font-medium text-muted-foreground tabular-nums">
          +{post.earnedXp} XP
        </span>
      </footer>
      <div className="space-y-1 px-1 pt-1 text-sm">
        {post.isMine && post.reactionsCount > 0 && (
          <p className="font-semibold">
            {post.reactionsCount} bravo{post.reactionsCount > 1 ? "s" : ""} reçu
            {post.reactionsCount > 1 ? "s" : ""}
          </p>
        )}
        {post.photo?.caption && (
          <p className="break-words">
            <span className="font-semibold">{post.isMine ? "Toi" : name}</span> {post.photo.caption}
          </p>
        )}
        <p className="text-muted-foreground">
          <span className="font-semibold text-foreground">{post.isMine ? "Tu" : name}</span>{" "}
          {post.isMine ? "as terminé" : "a terminé"} {formatMinutes(post.durationMinutes)}
          {post.subjectName && <> de {post.subjectName}</>}
          {milestone ? (
            <> : nouveau palier de {post.streakDays} jours, envoie un bravo !</>
          ) : (
            post.streakDays > 1 && <> · série de {post.streakDays} jours</>
          )}
        </p>
      </div>
      {post.canAddPhoto && !onToggle && <PhotoComposer postId={post.id} className="mt-3 rounded-[22px]" />}
    </article>
  );
}
