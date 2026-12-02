import { cn } from "@/lib/utils";
import { blobRadius } from "@/components/revio/organic-radius";
import { formatMinutes } from "@/modules/focus/domain/format";
import { STREAK_MILESTONES } from "@/modules/gamification/domain/levels";
import type { FeedPost } from "../contracts";
import { initials, userLabel } from "../domain/names";
import { CommentThread } from "./comment-thread";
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

const CONFETTI = [
  "right-[50px] top-[18px] size-[9px] rounded-full bg-revio-social",
  "right-[90px] top-[46px] h-3 w-[7px] rotate-[30deg] rounded-[2px] bg-white",
  "right-[24px] top-[60px] size-2.5 -rotate-[20deg] rounded-[3px] bg-primary",
  "right-[64px] top-[82px] size-1.5 rounded-full bg-revio-lime",
] as const;

/**
 * One completed session in the feed, as in the design. Never shows a grade. A streak milestone is the Deep Violet card with
 * its confetti that invites a bravo; the others are white cards: the person's initials, what they finished and when, the
 * XP as a lime pill (rewards only), the session on a dotted lilac panel, the bravo, then the lightning, the heart and
 * the comments. A post given its own `onToggle` (sample data) has the bravo only.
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

  if (milestone) {
    return (
      <article className="relative flex flex-col gap-3 overflow-hidden [border-radius:30px_36px_28px_34px/34px_28px_36px_30px] bg-revio-deep p-5 text-left text-white">
        {CONFETTI.map((c) => (
          <span key={c} aria-hidden className={cn("absolute", c)} />
        ))}
        <header className="flex flex-col gap-0.5">
          <p className="text-[15px] font-bold">
            {name} · {post.streakDays} jours de série
          </p>
          <p className="text-[13px] text-revio-deep-text">
            <span className="sr-only">
              {post.isMine ? "as terminé" : "a terminé"} {formatMinutes(post.durationMinutes)} ·{" "}
            </span>
            Nouveau palier · <time dateTime={post.createdAt}>{when}</time>
          </p>
        </header>
        <p className="font-heading text-[22px] leading-tight font-bold">
          {post.isMine ? "Tes amis peuvent te féliciter." : "Envoie-lui un bravo pour fêter ça."}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {!post.isMine && (
            <ReactionButton
              postId={post.id}
              count={post.reactionsCount}
              reacted={post.hasReacted}
              onToggle={onToggle}
              onDark
            />
          )}
          {post.isMine && post.reactionsCount > 0 && (
            <p className="text-sm">
              {post.reactionsCount} bravo{post.reactionsCount > 1 ? "s" : ""} reçu
              {post.reactionsCount > 1 ? "s" : ""}
            </p>
          )}
          <span className="rounded-full bg-white/15 px-3 py-1 text-xs font-bold">+{post.earnedXp} XP</span>
        </div>
        {/* A light panel: the comments keep their usual contrast on the Deep Violet card. */}
        {extras && (
          <div className="relative flex flex-wrap items-center gap-2 rounded-3xl bg-card p-2 text-foreground">
            {extras}
          </div>
        )}
      </article>
    );
  }

  return (
    <article className="flex flex-col gap-3.5 [border-radius:34px_26px_32px_30px/28px_34px_26px_32px] border bg-card p-5 text-left">
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          style={blobRadius(post.id.charCodeAt(0))}
          className="grid size-11 shrink-0 place-items-center bg-primary text-sm font-bold text-primary-foreground"
        >
          {initials(post.author)}
        </span>
        <div className="min-w-0 grow">
          <p className="text-[15px] leading-snug">
            <span className="font-bold">{post.isMine ? "Tu" : name}</span>{" "}
            {post.isMine ? "as terminé" : "a terminé"} {formatMinutes(post.durationMinutes)}
            {post.subjectName && (
              <>
                {" "}
                de <span className="font-bold">{post.subjectName}</span>
              </>
            )}
            {post.streakDays > 1 && <> · série de {post.streakDays} jours</>}
            {" !"}
          </p>
          <time dateTime={post.createdAt} className="text-[13px] text-revio-text-readable">
            {when}
          </time>
        </div>
        <span className="shrink-0 rounded-full bg-revio-lime px-2.5 py-1 text-xs font-bold text-revio-midnight">
          +{post.earnedXp} XP
        </span>
      </header>

      <div className="flex flex-col gap-1.5 [border-radius:28px_20px_26px_22px/22px_28px_20px_26px] bg-revio-lilac [background-image:radial-gradient(circle,color-mix(in_srgb,var(--primary)_30%,transparent)_1.2px,transparent_1.6px)] [background-size:14px_14px] px-[22px] py-5">
        <strong className="font-heading text-2xl leading-tight font-bold">
          {formatMinutes(post.durationMinutes)} de révision
        </strong>
        <span className="text-sm text-revio-text-readable">
          {post.subjectName ? `${post.subjectName} · ` : ""}
          {post.streakDays > 0
            ? `série de ${post.streakDays} jour${post.streakDays > 1 ? "s" : ""}`
            : "séance terminée"}
        </span>
      </div>

      <footer className="flex flex-wrap items-center gap-2">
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
      </footer>
    </article>
  );
}
