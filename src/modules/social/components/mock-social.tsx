import type { ReactNode } from "react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";

/**
 * The blocks of the Social design that have no table or server yet (the league). It is
 * shown as in the design with SAMPLE content, each marked « Données d'exemple », and every control is off: nothing here
 * reads or writes anything. Stan wires them to real data (docs/SOCIAL-BACKEND.md); the markup is meant to stay.
 */
function Frame({ label, className, children }: { label: string; className: string; children: ReactNode }) {
  return (
    <div
      role="group"
      aria-label={`${label} (exemple, pas encore disponible)`}
      className={cn("flex flex-col gap-3 text-left", className)}
    >
      <div>
        {/* A plain background behind the badge: its colour must read on the tinted cards too. */}
        <span className="inline-block rounded-full bg-background">
          <MockBadge />
        </span>
      </div>
      {children}
    </div>
  );
}

const LEAGUE = [
  { r: 1, n: "Nour", p: "2 140" },
  { r: 2, n: "Léo", p: "1 980" },
  { r: 3, n: "Toi", p: "1 920", up: 2 },
  { r: 4, n: "Sarah", p: "1 860" },
] as const;

/** The weekly league (Bronze), with the days left and the places gained. */
export function LeagueMock() {
  return (
    <Frame
      label="Ligue"
      className="[border-radius:34px_26px_36px_28px/28px_34px_26px_36px] border bg-card p-5"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h3 className="font-heading text-lg font-bold">Ligue Bronze</h3>
        <span className="text-[13px] text-revio-text-readable">Fin dans 2 j</span>
      </div>
      <ol className="flex flex-col gap-1.5">
        {LEAGUE.map((l) => (
          <li
            key={l.r}
            className={cn(
              "flex min-h-10 items-center gap-3 [border-radius:16px_14px_18px_14px] px-3.5 text-sm",
              l.n === "Toi" ? "bg-primary font-semibold text-primary-foreground" : "bg-brand-soft",
            )}
          >
            <span className="w-4 text-center font-bold tabular-nums">{l.r}</span>
            <span className="min-w-0 grow truncate">
              {l.n}
              {"up" in l && (
                <span className="ml-2 inline-flex items-center gap-0.5 rounded-full bg-revio-lime px-1.5 py-0.5 text-[11px] font-bold text-revio-midnight">
                  ▲{l.up}
                </span>
              )}
            </span>
            <span className="font-bold tabular-nums">{l.p}</span>
          </li>
        ))}
      </ol>
    </Frame>
  );
}
