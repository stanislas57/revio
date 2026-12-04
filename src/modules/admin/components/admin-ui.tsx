import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { PERIODS, type Period } from "../domain/stats";

/** Small figures in a row ("Comptes 12", "Pages vues 340"…). */
export function StatGrid({
  items,
}: {
  items: readonly { label: string; value: ReactNode; hint?: string }[];
}) {
  return (
    <dl className="grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
      {items.map((item) => (
        <div key={item.label} className="rounded-lg border p-3">
          <dt className="text-muted-foreground">{item.label}</dt>
          <dd className="text-2xl font-semibold tabular-nums">{item.value}</dd>
          {item.hint && <dd className="text-xs text-muted-foreground">{item.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}

/** 7 / 30 / 90 days, as links (works without JavaScript). */
export function PeriodPicker({ basePath, current }: { basePath: string; current: Period }) {
  return (
    <div role="group" aria-label="Période" className="flex gap-1 rounded-lg border p-1">
      {PERIODS.map((p) => (
        <Link
          key={p}
          href={`${basePath}?jours=${p}`}
          aria-current={p === current ? "true" : undefined}
          className={cn(
            "flex min-h-9 items-center rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
            p === current ? "bg-muted text-foreground" : "text-muted-foreground hover:bg-muted",
          )}
        >
          {p} jours
        </Link>
      ))}
    </div>
  );
}

export function Section({
  title,
  children,
  action,
}: {
  title: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function SimpleTable({
  caption,
  headers,
  rows,
  empty,
}: {
  caption: string;
  headers: readonly string[];
  rows: readonly (readonly ReactNode[])[];
  empty: string;
}) {
  if (!rows.length) return <p className="rounded-lg border p-4 text-sm text-muted-foreground">{empty}</p>;
  return (
    <div className="overflow-x-auto rounded-lg border">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{caption}</caption>
        <thead className="bg-muted/50 text-muted-foreground">
          <tr>
            {headers.map((h, i) => (
              <th key={h} scope="col" className={cn("px-3 py-2 font-medium", i > 0 && "text-right")}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t">
              {row.map((cell, i) => (
                <td key={i} className={cn("px-3 py-2", i > 0 && "text-right tabular-nums")}>
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

const dateTime = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "Europe/Paris",
});
export const formatDateTime = (iso: string | null) => (iso ? dateTime.format(new Date(iso)) : "Jamais");
export const nf = new Intl.NumberFormat("fr-FR");
