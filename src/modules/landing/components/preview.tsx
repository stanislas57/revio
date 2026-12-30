import { Clock, Flame, HandHeart, Sparkles } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { ProgressBar } from "@/modules/gamification/components/progress-bar";
import {
  DEMO_FEED,
  DEMO_LEVEL,
  DEMO_SESSION,
  DEMO_SESSION_XP,
  DEMO_STREAK_DAYS,
  DEMO_XP,
} from "../demo-data";
import { MockChip, Tilt } from "./motion";
import { Reveal } from "./reveal";
import { XpCount } from "./xp-count";

const nf = new Intl.NumberFormat("fr-FR");

function Panel({ title, className, children }: { title: string; className: string; children: ReactNode }) {
  return (
    <Tilt className="h-full rounded-[28px]">
      <figure
        className={`relative flex h-full flex-col items-center gap-4 overflow-hidden rounded-[28px] p-6 shadow-[0_24px_50px_-30px_rgb(11_76_70/0.7)] ${className}`}
      >
        <span aria-hidden className="absolute -top-14 -right-12 size-40 rounded-full bg-white/15" />
        <figcaption className="relative flex flex-wrap items-center justify-center gap-2 font-heading text-sm font-bold">
          {title}
          <MockChip />
        </figcaption>
        {children}
      </figure>
    </Tilt>
  );
}

/** Illustrative previews (static, invented data from demo-data.ts), in the app's gradient cards (D-106). */
export function Preview() {
  const percent = Math.floor(DEMO_LEVEL.progress * 100);
  return (
    <section id="apercu" aria-labelledby="apercu-title" className="scroll-mt-20 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-6xl px-4">
        <div className="mx-auto max-w-2xl space-y-3 text-center">
          <h2 id="apercu-title" className="landing-display text-3xl sm:text-4xl">
            Côté <em className="landing-gradient-text landing-shimmer not-italic">révisions</em>
          </h2>
          <p className="text-revio-text-readable dark:text-[#bfe3d7]">
            Des exemples illustratifs avec des données inventées, pour montrer l&apos;idée.
          </p>
        </div>
        <div className="landing-stagger mt-10 grid gap-5 lg:grid-cols-3">
          <Panel
            title="Fin de séance"
            className="bg-[linear-gradient(160deg,#137c58,#0d6150_55%,#0b4c46)] text-white"
          >
            <p className="relative font-heading text-6xl font-black text-revio-lime">
              <XpCount value={DEMO_SESSION_XP} /> <span className="text-2xl">XP</span>
            </p>
            <ul className="relative space-y-1 text-sm text-[#d9f0e9]">
              {DEMO_SESSION.breakdown.map((item) => (
                <li key={item.label}>
                  {item.label} : +{item.xp} XP
                </li>
              ))}
            </ul>
            <dl className="relative grid w-full grid-cols-2 gap-2 text-sm">
              <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
                <dt className="flex items-center justify-center gap-1.5 text-xs text-[#d9f0e9]">
                  <Clock className="size-3.5" aria-hidden /> Durée
                </dt>
                <dd className="mt-1 font-heading font-bold">1 h 05</dd>
              </div>
              <div className="rounded-2xl bg-white/12 p-3 ring-1 ring-white/25">
                <dt className="flex items-center justify-center gap-1.5 text-xs text-[#d9f0e9]">
                  <Flame className="size-3.5 text-revio-lime" aria-hidden /> Série
                </dt>
                <dd className="mt-1 font-heading font-bold">{DEMO_STREAK_DAYS} jours</dd>
              </div>
            </dl>
          </Panel>
          <Panel title="Niveau" className="bg-[linear-gradient(150deg,#0d6150_0%,#0b4c46_100%)] text-white">
            <div className="relative flex items-center justify-center gap-2">
              <Sparkles className="size-4 text-revio-lime" aria-hidden />
              <p className="font-heading font-bold">
                Niveau {DEMO_LEVEL.current.number} · {DEMO_LEVEL.current.name}
              </p>
            </div>
            <p className="relative font-heading text-5xl font-black">
              {nf.format(DEMO_XP)} <span className="text-xl text-[#d9f0e9]">XP</span>
            </p>
            <ProgressBar
              value={percent}
              label={`Progression vers ${DEMO_LEVEL.next?.name}`}
              className="relative h-3 bg-white/20"
              barClassName="bg-revio-lime"
            />
            <p className="relative text-sm text-[#d9f0e9]">
              Encore {nf.format(DEMO_LEVEL.xpUntilNextLevel ?? 0)} XP pour atteindre {DEMO_LEVEL.next?.name} (
              {percent} %).
            </p>
            <span
              aria-hidden
              className="landing-float absolute right-5 bottom-4 text-3xl"
              style={{ "--d": "5.5s", "--r": "10deg" } as CSSProperties}
            >
              🏆
            </span>
          </Panel>
          <Panel
            title="Fil d'activité"
            className="bg-white text-[#0b4c46] ring-1 ring-[#cde9df] ring-inset dark:bg-white/5 dark:text-[#a9dcc9] dark:ring-white/10"
          >
            <ul className="relative w-full space-y-3">
              {DEMO_FEED.map((post, i) => (
                <li
                  key={post.name}
                  className="flex items-center gap-3 rounded-2xl bg-white/80 p-3 text-left transition-transform hover:translate-x-1 motion-reduce:transition-none dark:bg-black/25"
                >
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full font-heading text-sm font-bold text-white"
                    style={{ background: ["#137c58", "#0d6150", "#0b4c46"][i % 3] }}
                  >
                    {post.initials}
                  </span>
                  <p className="text-sm leading-snug">
                    <span className="font-bold">{post.name}</span> {post.text}
                    {post.subject && <span className="font-bold"> {post.subject}</span>}
                    <span className="mt-1 flex items-center gap-1.5 text-xs font-semibold">
                      <HandHeart className="size-3.5" aria-hidden /> {post.kudos} bravos
                    </span>
                  </p>
                </li>
              ))}
            </ul>
            <p className="relative text-xs font-medium">
              Tes amis ne voient que les séances que tu choisis de partager. Jamais tes notes.
            </p>
          </Panel>
        </div>
      </Reveal>
    </section>
  );
}
