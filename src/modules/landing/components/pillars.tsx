"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import { DEMO_FRIENDS_LIVE, DEMO_SESSION_XP, DEMO_XP } from "../demo-data";
import { FriendsDemo, PlanDemo, StreakDemo, XpDemo } from "./pillar-demos";
import { PillarStatusBadge, PillarsHeading, pillar, type PillarId } from "./pillars-content";
import { Tilt } from "./motion";
import { Reveal } from "./reveal";
import { useInViewOnce, usePrefersReducedMotion } from "./use-in-view-once";

const TILE_LOOK = {
  violet: "bg-[#edf6f2] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#a9dcc9]",
  pink: "bg-white text-[#0b4c46] ring-1 ring-inset ring-[#cde9df] dark:bg-white/5 dark:text-[#a9dcc9] dark:ring-white/10",
  blue: "bg-[#edf6f2] text-[#0b4c46] dark:bg-[#0b3b35] dark:text-[#a9dcc9]",
  lime: "bg-white text-[#0b4c46] ring-1 ring-inset ring-[#cde9df] dark:bg-white/5 dark:text-[#a9dcc9] dark:ring-white/10",
} as const;

function Tile({
  pillarId,
  subtitle,
  caption,
  look,
  emoji,
  className,
  children,
}: {
  pillarId: PillarId;
  subtitle?: string;
  caption?: string;
  look: keyof typeof TILE_LOOK;
  emoji: string;
  className?: string;
  children: ReactNode;
}) {
  const p = pillar(pillarId);
  return (
    <Tilt className={cn("rounded-[28px]", className)} max={5}>
      <article
        aria-labelledby={`bento-${pillarId}-${subtitle ?? "main"}`}
        className={cn(
          "landing-wiggle-hover flex h-full flex-col gap-4 rounded-[28px] p-5 text-center shadow-sm",
          TILE_LOOK[look],
        )}
      >
        <header className="space-y-2">
          <div className="flex flex-col items-center gap-2">
            <span
              aria-hidden
              className="landing-wiggle-target grid size-12 place-items-center rounded-2xl bg-white/80 text-2xl shadow-sm dark:bg-black/25"
            >
              {emoji}
            </span>
            <span className="inline-flex rounded-full bg-white dark:bg-[#0a3734]">
              <PillarStatusBadge status={p.status} />
            </span>
          </div>
          <h3 id={`bento-${pillarId}-${subtitle ?? "main"}`} className="font-heading text-xl font-black">
            {p.title}
            {subtitle && <span className="font-semibold opacity-80"> · {subtitle}</span>}
          </h3>
          {caption && <p className="text-sm font-medium opacity-90">{caption}</p>}
        </header>
        <div className="flex-1 rounded-3xl bg-card p-3 text-foreground shadow-inner">{children}</div>
      </article>
    </Tilt>
  );
}

/**
 * The other pillars, secondary to the grades, as a grid where each tile reacts. When the grid comes into view, once: the XP figure
 * climbs by the XP of a session, the streak lights up day after day, friends switch to "en révision". Every
 * tile also has its own buttons, in its pastel colour, and leans towards the mouse (D-106). With reduced motion the
 * final state is shown at once.
 */
export function Pillars({ id = "piliers" }: { id?: string }) {
  const grid = useRef<HTMLUListElement>(null);
  const inView = useInViewOnce(grid);
  const reduced = usePrefersReducedMotion();
  const [lit, setLit] = useState(0);
  const [studying, setStudying] = useState(1);

  // Streak: one more day lit every 160 ms, up to six. Friends: one more "en révision" every 700 ms, up to three.
  useEffect(() => {
    if (!inView || reduced || lit >= 6) return;
    const t = window.setTimeout(() => setLit((n) => n + 1), lit === 0 ? 300 : 160);
    return () => window.clearTimeout(t);
  }, [inView, reduced, lit]);
  useEffect(() => {
    if (!inView || reduced || studying >= 3) return;
    const t = window.setTimeout(() => setStudying((n) => n + 1), 700);
    return () => window.clearTimeout(t);
  }, [inView, reduced, studying]);

  const litDays = reduced ? 6 : lit;
  const live = new Set(DEMO_FRIENDS_LIVE.slice(0, reduced ? 3 : studying).map((f) => f.name));

  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-20 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-6xl px-4">
        <PillarsHeading id={`${id}-title`} />
        <p className="mt-4 flex flex-wrap items-center justify-center gap-2 text-center text-sm text-revio-text-readable dark:text-[#bfe3d7]">
          <MockBadge /> Chaque case réagit : touche les boutons. Exemples, données inventées.
        </p>
        <ul ref={grid} className="landing-stagger mt-10 grid gap-4 md:grid-cols-2">
          <li>
            <Tile pillarId="motivation" subtitle="XP" look="lime" emoji="⚡" className="h-full">
              <XpDemo climbFrom={DEMO_XP - DEMO_SESSION_XP} active={inView} />
            </Tile>
          </li>
          <li>
            <Tile pillarId="motivation" subtitle="Série" look="pink" emoji="🔥" className="h-full">
              <StreakDemo litDays={litDays} />
            </Tile>
          </li>
          <li>
            <Tile
              pillarId="amis"
              look="blue"
              emoji="🤝"
              caption="Tu vois qui révise, tu encourages. Jamais tes notes."
              className="h-full"
            >
              <FriendsDemo studyingNow={live} />
            </Tile>
          </li>
          <li>
            <Tile
              pillarId="organiser"
              look="violet"
              emoji="📅"
              caption="Coche une séance : la semaine avance."
              className="h-full"
            >
              <PlanDemo />
            </Tile>
          </li>
        </ul>
      </Reveal>
    </section>
  );
}
