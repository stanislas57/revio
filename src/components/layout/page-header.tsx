import type { ReactNode } from "react";
import { WavyUnderline } from "@/components/revio/wavy-underline";

/**
 * Page title of the design: a small grey line above (the period, the count, the context), the title in Space
 * Grotesk 30 px on a phone and 40 px from 768 px, the hand-drawn magenta wave under it, and, on the right, the
 * actions of the page (switches, buttons). Left aligned.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  /** The small line above the title. */
  description?: string;
  /** Buttons or switches placed on the right of the title. */
  actions?: ReactNode;
}) {
  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="flex flex-col items-start gap-0.5">
        {description && <p className="text-[13px] text-revio-text-secondary md:text-sm">{description}</p>}
        <h1 className="text-[1.875rem] leading-[1.1] md:text-[2.5rem]">{title}</h1>
        <WavyUnderline />
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </header>
  );
}
