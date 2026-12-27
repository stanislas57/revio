import type { ReactNode } from "react";

/**
 * Page title of variant B (D-94): on the line of the header, between the « R » ring and « TOI » (the header is laid
 * over the top of the page, so the title is pulled up into it when it comes first), in Space Grotesk Black 24 px (30 px from 768 px).
 * Under it, the small grey line (the period, the count, the context) and the actions of the page.
 */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: ReactNode;
  /** The small line under the title. */
  description?: string;
  /** Buttons or switches of the page. */
  actions?: ReactNode;
}) {
  return (
    // Pulled up into the header line only when it opens the page; after a « back » link it stays under it.
    <div className="group mb-6 space-y-3 first:-mt-[3.25rem]">
      <div className="flex min-h-10 items-center group-first:pr-14 group-first:pl-12">
        <h1 className="font-heading text-2xl leading-tight font-black tracking-[-0.03em] md:text-3xl">
          {title}
        </h1>
      </div>
      {(description || actions) && (
        <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          {description && <p className="text-sm text-revio-text-readable">{description}</p>}
          {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
        </div>
      )}
    </div>
  );
}
