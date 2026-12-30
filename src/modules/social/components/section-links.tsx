import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MockBadge } from "@/components/states/not-implemented";

export type SectionLink = {
  href: string;
  title: string;
  description: string;
  icon: LucideIcon;
  /** The destination still shows sample data (shown next to the link, never hidden). */
  mock?: boolean;
};

/**
 * Links to the sub-pages of a tab. Each link is a block of at least 44 px whose accessible name is its
 * title followed by its description, so a screen reader announces where it leads.
 */
/** A coloured square per link (D-101), in the four hues of the app. */
const LINK_HUES = [
  "bg-[#e3f2ed] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#bfe3d7]",
  "bg-[#e3f2ed] text-[#0d6150] dark:bg-[#0b3b35] dark:text-[#a9e3d0]",
  "bg-[#efffc4] text-[#3f5a00] dark:bg-[#25330a] dark:text-[#d4f07a]",
  "bg-[#e3f2ed] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#a9dcc9]",
] as const;

export function SectionLinks({
  label,
  links,
  single = false,
}: {
  label: string;
  links: SectionLink[];
  /** One column (a narrow side column) instead of two from 640 px. */
  single?: boolean;
}) {
  return (
    <nav aria-label={label}>
      <ul className={cn("grid gap-2", !single && "sm:grid-cols-2")}>
        {links.map(({ href, title, description, icon: Icon, mock }, i) => (
          <li key={href}>
            <Link
              href={href}
              className="flex min-h-11 items-center gap-3 [border-radius:24px_20px_26px_22px/22px_26px_20px_24px] border bg-card px-3.5 py-2 transition-colors outline-none hover:bg-brand-soft/60 focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-9 shrink-0 place-items-center rounded-xl",
                  LINK_HUES[i % LINK_HUES.length],
                )}
              >
                <Icon className="size-5" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-medium">{title}</span>
                <span className="block text-xs text-revio-text-readable">{description}</span>
                {mock && (
                  <span className="mt-1 block">
                    <MockBadge />
                  </span>
                )}
              </span>
              <ChevronRight className="size-4 shrink-0 text-revio-text-readable" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
