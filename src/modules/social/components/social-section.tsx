import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cardRadius, blobRadius } from "@/components/revio/organic-radius";
import { cn } from "@/lib/utils";

/** Backgrounds of the sections, as the design's cards: outlined, lilac, blush, soft. */
const TONES = {
  outline: "border-[1.5px] border-revio-lilac-line bg-card",
  lilac: "bg-revio-lilac",
  blush: "bg-revio-blush",
  soft: "bg-brand-soft",
} as const;

/**
 * A small section of the Social page (D-54): its own organic card with a coloured icon, a title and air around it, so the
 * page is a few clear blocks instead of one long condensed column. The heading id is what names the region (kept as before).
 */
export function SocialSection({
  id,
  titleId,
  title,
  icon: Icon,
  tone = "outline",
  n = 0,
  children,
}: {
  id?: string;
  titleId: string;
  title: string;
  icon: LucideIcon;
  tone?: keyof typeof TONES;
  /** Picks the corners, so neighbouring sections do not look alike. */
  n?: number;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      aria-labelledby={titleId}
      style={cardRadius(n)}
      className={cn("scroll-mt-20 space-y-4 p-5 sm:p-6", TONES[tone])}
    >
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          style={blobRadius(n)}
          className="grid size-11 shrink-0 place-items-center bg-revio-deep text-white"
        >
          <Icon className="size-5" />
        </span>
        <h2 id={titleId} className="font-heading text-xl font-extrabold">
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}
