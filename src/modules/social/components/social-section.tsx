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
    section: "bg-[#e3eeff] dark:bg-[#16264d]",
    icon: "bg-[#2f5bd8] text-white",
    title: "text-[#173a8a] dark:text-[#a9c6ff]",
  },
  pink: {
    section: "bg-[#ffe3f2] dark:bg-[#3d1630]",
    icon: "bg-[#c2187a] text-white",
    title: "text-[#7a0b4c] dark:text-[#ffaedb]",
  },
  violet: {
    section: "bg-[#ede4ff] dark:bg-[#2a1f55]",
    icon: "bg-[#7b2ff7] text-white",
    title: "text-[#4a17a8] dark:text-[#cdb8ff]",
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
