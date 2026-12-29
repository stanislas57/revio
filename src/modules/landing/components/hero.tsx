import Link from "next/link";
import { ArrowUpRight, Calculator, Play } from "lucide-react";
import type { CSSProperties } from "react";
import { SIGNUP_PATH } from "@/lib/routes";
import { LandingSky, Tilt } from "./motion";
import { TargetDemo } from "./target-demo";

const LOOP = ["Saisis tes notes", "Vois ta moyenne", "Vise la bonne note", "Révise"];
const LOOP_LOOK = [
  "bg-[#f3eeff] text-[#4a17a8] dark:bg-[#2a1f55] dark:text-[#cdb8ff]",
  "bg-white text-[#4a17a8] ring-1 ring-inset ring-[#e7ddfb] dark:bg-white/5 dark:text-[#cdb8ff] dark:ring-white/10",
  "bg-[#f3eeff] text-[#4a17a8] dark:bg-[#2a1f55] dark:text-[#cdb8ff]",
  "bg-revio-lime text-revio-midnight",
];
const LOOP_EMOJI = ["✍️", "📊", "🎯", "🌳"];

/** The subjects that scroll under the hero: decorative, as the app's tiles. */
const STRIP = [
  { e: "📐", n: "Maths", c: "bg-[#f3eeff] text-[#4a17a8]" },
  { e: "📖", n: "Français", c: "bg-white text-[#4a17a8] ring-1 ring-inset ring-[#e7ddfb]" },
  { e: "🌍", n: "Anglais", c: "bg-[#f3eeff] text-[#4a17a8]" },
  { e: "🧪", n: "SVT", c: "bg-white text-[#4a17a8] ring-1 ring-inset ring-[#e7ddfb]" },
  { e: "🏛️", n: "Histoire-Géo", c: "bg-[#f3eeff] text-[#4a17a8]" },
  { e: "💭", n: "Philosophie", c: "bg-white text-[#4a17a8] ring-1 ring-inset ring-[#e7ddfb]" },
  { e: "⚗️", n: "Physique-Chimie", c: "bg-[#f3eeff] text-[#4a17a8]" },
  { e: "📈", n: "SES", c: "bg-white text-[#4a17a8] ring-1 ring-inset ring-[#e7ddfb]" },
  { e: "⚖️", n: "Droit", c: "bg-[#f3eeff] text-[#4a17a8]" },
];

/** A title whose words arrive one after the other, once (decorative: the sentence reads as plain text). */
function Words({ text, from = 0, className = "" }: { text: string; from?: number; className?: string }) {
  return text.split(" ").map((word, i) => (
    <span key={`${word}-${i}`}>
      {i > 0 && " "}
      <span className={`landing-word inline-block ${className}`} style={{ "--i": from + i } as CSSProperties}>
        {word}
      </span>
    </span>
  ));
}

const focusRing = "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

/**
 * The hero states the app's first use: the average, and the grade to aim for at the next test (D-106: in the app's
 * colours, a moving sky, a card that leans towards the mouse, the loop in coloured steps, subjects that scroll).
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="relative isolate">
      <LandingSky className="-z-10" />
      <div className="mx-auto max-w-6xl px-4 pt-10 pb-10 sm:pt-16">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="mx-auto max-w-2xl space-y-6 text-center lg:text-left">
            <p className="inline-flex items-center gap-2 rounded-full border border-revio-lilac-line bg-white/80 px-3 py-1.5 text-xs font-bold tracking-wide text-revio-primary-hover uppercase shadow-sm backdrop-blur dark:border-white/15 dark:bg-white/10 dark:text-[#cdb8ff]">
              <span aria-hidden className="landing-pulse size-2 rounded-full bg-revio-lime" />
              Moyenne et notes à viser
            </p>
            {/* Provisional title, not an official slogan until the founders validate it. */}
            <h1
              id="hero-title"
              className="landing-display text-[2.6rem] leading-[1.02] text-balance sm:text-[3.8rem]"
            >
              <Words text="Calcule ta moyenne." />{" "}
              <em className="block not-italic">
                <Words
                  text="Sache quelle note viser."
                  from={3}
                  className="landing-gradient-text landing-shimmer"
                />
              </em>
            </h1>
            <p className="mx-auto max-w-xl text-lg text-pretty text-revio-text-readable lg:mx-0 dark:text-[#cfc6e6]">
              Il te faut combien au prochain contrôle ? Revio le calcule à partir de tes notes, de tes
              coefficients et de l&apos;objectif que tu te fixes pour réussir ton année.
            </p>
            <div className="flex flex-col items-center justify-center gap-3 sm:flex-row lg:justify-start">
              <Link
                href={SIGNUP_PATH}
                style={{ "--pulse": "rgb(123 47 247 / 0.55)" } as CSSProperties}
                className={`landing-shine landing-pulse relative inline-flex min-h-13 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#7b2ff7,#6a23e0_55%,#5b1bc4)] px-6 font-heading text-base font-bold text-white shadow-[0_14px_30px_-12px_rgb(123_47_247/0.8)] transition-transform hover:-translate-y-0.5 hover:scale-[1.02] motion-reduce:transition-none sm:w-auto ${focusRing}`}
              >
                Rejoindre la bêta <ArrowUpRight className="size-5" aria-hidden />
              </Link>
              <Link
                href="/demo"
                className={`landing-wiggle-hover inline-flex min-h-13 w-full items-center justify-center gap-2 rounded-2xl border-2 border-revio-lilac-line bg-white/85 px-6 font-heading text-base font-bold text-revio-primary-hover backdrop-blur transition-transform hover:-translate-y-0.5 motion-reduce:transition-none sm:w-auto dark:border-white/20 dark:bg-white/10 dark:text-white ${focusRing}`}
              >
                <span className="landing-wiggle-target grid size-7 place-items-center rounded-full bg-revio-lime text-revio-midnight">
                  <Play className="size-3.5 fill-current" aria-hidden />
                </span>
                Explorer la démo
              </Link>
            </div>
            <p>
              <Link
                href="/calculateur/note-a-viser"
                className={`inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-semibold text-revio-primary-hover underline decoration-2 underline-offset-4 hover:decoration-revio-primary dark:text-[#cdb8ff] ${focusRing}`}
              >
                <Calculator className="size-4" aria-hidden />
                Calculer ma note à viser, sans compte
              </Link>
            </p>
            <p className="text-sm text-revio-text-secondary dark:text-[#b8b0d0]">
              Version de démonstration, en cours de construction. Aucun paiement n&apos;est demandé.
            </p>
          </div>
          <div className="relative mx-auto w-full max-w-xl">
            {/* Little cards around the example, floating (decorative). */}
            <span
              aria-hidden
              className="landing-float absolute -top-5 -left-3 z-10 hidden rounded-2xl bg-revio-lime px-3 py-2 font-heading text-sm font-black text-revio-midnight shadow-lg sm:block"
              style={{ "--d": "5s", "--r": "-6deg" } as CSSProperties}
            >
              +25 XP ⚡
            </span>
            <span
              aria-hidden
              className="landing-float absolute -right-3 -bottom-5 z-10 hidden rounded-2xl bg-white px-3 py-2 font-heading text-sm font-bold text-[#4a17a8] shadow-lg sm:block dark:bg-[#2a1f55] dark:text-[#cdb8ff]"
              style={{ "--d": "6.5s", "--r": "5deg", "--delay": "-2s" } as CSSProperties}
            >
              🔥 14 jours de série
            </span>
            <Tilt className="rounded-[28px]">
              <TargetDemo />
            </Tilt>
          </div>
        </div>

        <ol
          aria-label="La boucle de Revio"
          className="landing-step-glow mx-auto mt-12 flex max-w-4xl flex-wrap items-center justify-center gap-2 sm:gap-3"
        >
          {LOOP.map((step, i) => (
            <li
              key={step}
              className={`flex items-center gap-2 rounded-full px-4 py-2 font-heading text-sm font-bold shadow-sm ${LOOP_LOOK[i]}`}
            >
              <span aria-hidden>{LOOP_EMOJI[i]}</span>
              <span>{step}</span>
              {i < LOOP.length - 1 && (
                <span aria-hidden className="opacity-60">
                  ✦
                </span>
              )}
            </li>
          ))}
        </ol>
      </div>

      {/* The subjects scroll by in two rows, one each way (decorative; pauses under the mouse or with the button). */}
      <div
        aria-hidden
        className="landing-marquee space-y-3 overflow-hidden border-y border-revio-lilac-line/60 bg-white/50 py-3 backdrop-blur dark:border-white/10 dark:bg-white/5"
      >
        {[false, true].map((reverse) => (
          <div
            key={String(reverse)}
            className={`landing-marquee-track flex w-max gap-3 ${reverse ? "landing-reverse" : ""}`}
          >
            {[...(reverse ? [...STRIP].reverse() : STRIP), ...(reverse ? [...STRIP].reverse() : STRIP)].map(
              (s, i) => (
                <span
                  key={`${s.n}-${i}`}
                  className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2 font-heading text-sm font-bold ${s.c}`}
                >
                  <span className="grid size-7 place-items-center rounded-lg bg-white/75 text-base">
                    {s.e}
                  </span>
                  {s.n}
                </span>
              ),
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
