import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cardRadius, blobRadius } from "@/components/revio/organic-radius";
import { cn } from "@/lib/utils";

/**
 * The colours of the sections (D-101): each one its pastel, its icon square in the strong colour of that hue, the title
 * in the dark of that hue — the four hues of the subject tiles, so the app keeps one palette. Text reaches 4.5:1.
 */
const TONES = {
  outline: {
    section: "border-[1.5px] border-revio-lilac-line bg-card",
    icon: "bg-revio-deep text-white",
    title: "",
  },
  sky: {
    section: "bg-[#e3f2ed] dark:bg-[#0b3b35]",
    icon: "bg-[#14806b] text-white",
    title: "text-[#0b4c46] dark:text-[#a9e3d0]",
  },
  pink: {
    section: "bg-[#e3f2ed] dark:bg-[#0b3b35]",
    icon: "bg-[#137c58] text-white",
    title: "text-[#12503d] dark:text-[#bfe3d7]",
  },
  violet: {
    section: "bg-[#e3f2ed] dark:bg-[#0b3b35]",
    icon: "bg-[#137c58] text-white",
    title: "text-[#0b4c46] dark:text-[#a9dcc9]",
  },
  // D-147: the feed only, quiet like a magazine, on the white of the app.
  elegant: {
    section:
      "bg-card ring-1 ring-revio-lilac-line shadow-[0_24px_50px_-34px_rgb(11_76_70/0.45)] dark:ring-white/10",
    icon: "bg-[#e3f2ed] text-[#137c58] shadow-none dark:bg-white/10 dark:text-[#bfe3d7]",
    title: "font-semibold tracking-tight",
  },
  lime: {
    section: "bg-[#efffc4] dark:bg-[#25330a]",
    icon: "bg-revio-lime text-revio-midnight",
    title: "text-[#3f5a00] dark:text-[#d4f07a]",
  },
} as const;

/**
 * A small section of the Social page (D-55): its own organic card with a coloured icon, a title and air around it, so the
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
      className={cn("scroll-mt-20 space-y-4 p-5 sm:p-6", TONES[tone].section)}
    >
      <header className="flex items-center gap-3">
        <span
          aria-hidden
          style={blobRadius(n)}
          className={cn("grid size-11 shrink-0 place-items-center shadow-sm", TONES[tone].icon)}
        >
          <Icon className="size-5" />
        </span>
        <h2 id={titleId} className={cn("font-heading text-xl font-extrabold", TONES[tone].title)}>
          {title}
        </h2>
      </header>
      {children}
    </section>
  );
}
