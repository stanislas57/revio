import Link from "next/link";
import { BookPlus, Flame, Target, Zap, type LucideIcon } from "lucide-react";
import type { NextAction } from "../domain/next-action";

const ICONS: Record<NextAction["kind"], LucideIcon> = {
  "first-subject": BookPlus,
  exam: Target,
  streak: Flame,
  focus: Zap,
};

/**
 * « Ta prochaine action » (D-60): the one thing the home asks for, as a big gradient card with ONE big button. The data of the
 * person (subjects, tests, streak) is already turned into the sentence, in `nextAction`.
 */
export function HomeActionCard({ action, name }: { action: NextAction; name: string }) {
  const Icon = ICONS[action.kind];
  return (
    <section
      aria-labelledby="home-title"
      className="relative overflow-hidden [border-radius:44px_36px_48px_38px/38px_46px_36px_44px] bg-[image:var(--revio-cta-gradient)] p-6 text-white shadow-[0_18px_40px_rgba(123,47,247,0.25)] sm:p-10"
    >
      <span aria-hidden className="absolute -top-14 -right-10 size-44 rounded-full bg-white/15" />
      <span aria-hidden className="absolute -bottom-16 -left-10 size-40 rounded-full bg-revio-lime/20" />
      <div className="relative space-y-5">
        <p className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white/90">
          <span className="grid size-9 place-items-center rounded-full bg-white/20">
            <Icon className="size-5" aria-hidden />
          </span>
          Accueil{name ? ` · Salut, ${name} !` : ""}
        </p>
        <div className="space-y-2">
          <p className="text-sm font-bold tracking-wide text-white/80 uppercase">Ta prochaine action</p>
          <h1
            id="home-title"
            className="font-heading text-[2rem] leading-[1.05] font-extrabold tracking-[-0.03em] text-balance sm:text-5xl"
          >
            {action.title}
          </h1>
          <p className="text-base text-white/90 sm:text-lg">{action.text}</p>
        </div>
        <Link
          href={action.cta.href}
          className="inline-flex min-h-14 w-full items-center justify-center gap-3 rounded-full bg-white px-8 font-heading text-lg font-bold text-revio-deep shadow-[0_10px_0_0_rgba(26,16,48,0.18)] transition-transform outline-none focus-visible:ring-[3px] focus-visible:ring-white/70 motion-safe:active:translate-y-1 sm:w-auto"
        >
          <Zap className="size-5" aria-hidden />
          {action.cta.label}
        </Link>
      </div>
    </section>
  );
}
