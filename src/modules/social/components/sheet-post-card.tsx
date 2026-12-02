import type { ReactNode } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import type { FeedPost, SheetSummary } from "../contracts";
import { SHEET_XP, SHEET_XP_MIN_CARDS, sheetSummary } from "../domain/sheets";
import { initials, userLabel } from "../domain/names";

/**
 * A shared sheet in the feed, as in the design: who shared it, the lime « +40 XP si révisée » when the caller can
 * still earn it, the sheet on a dotted lilac panel, the reactions and « Réviser la fiche ».
 */
export function SheetPostCard({
  post,
  sheet,
  when,
  children,
}: {
  post: FeedPost;
  sheet: SheetSummary;
  when: string;
  /** Reaction and comment buttons. */
  children?: ReactNode;
}) {
  const name = post.isMine ? "Toi" : userLabel(post.author);
  const rewarding = !sheet.isMine && !sheet.reviewedByMe && sheet.cardCount >= SHEET_XP_MIN_CARDS;
  return (
    <article className="flex flex-col gap-3.5 [border-radius:34px_26px_32px_30px/28px_34px_26px_32px] border bg-card p-5 text-left">
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          className="grid size-11 shrink-0 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-primary text-sm font-bold text-primary-foreground"
        >
          {initials(post.author)}
        </span>
        <div className="min-w-0 grow">
          <p className="text-[15px] font-bold break-words">
            {name} {post.isMine ? "as partagé" : "a partagé"} une fiche
          </p>
          <time dateTime={post.createdAt} className="text-[13px] text-revio-text-readable">
            {when}
          </time>
        </div>
        {rewarding && (
          <span className="shrink-0 rounded-full bg-revio-lime px-2.5 py-1 text-xs font-bold text-revio-midnight">
            +{SHEET_XP} XP si révisée
          </span>
        )}
      </header>
      <div className="flex flex-col gap-1.5 [border-radius:28px_20px_26px_22px/22px_28px_20px_26px] bg-revio-lilac [background-image:radial-gradient(circle,color-mix(in_srgb,var(--primary)_30%,transparent)_1.2px,transparent_1.6px)] [background-size:14px_14px] px-[22px] py-5">
        <strong className="font-heading text-2xl leading-tight font-bold break-words">{sheet.title}</strong>
        <span className="text-sm text-revio-text-readable">{sheetSummary(sheet)}</span>
      </div>
      <footer className="flex flex-wrap items-center gap-2">
        {children}
        <Button asChild className="ml-auto min-h-11 px-5">
          <Link href={`/social/fiches/${sheet.id}`}>
            {sheet.reviewedByMe ? "Revoir la fiche" : "Réviser la fiche"}
          </Link>
        </Button>
      </footer>
    </article>
  );
}
