import Link from "next/link";
import { BookOpenCheck, Calculator, Flame, Timer, Users, Zap } from "lucide-react";
import { cn } from "@/lib/utils";
import { StartButton } from "./start-button";
import { MOCK } from "./mock";

/**
 * A small square tile (icon, big figure, label). `compact` is the really small one (four in a row on a phone: the hint
 * is then only read aloud); the default is a little roomier and writes its hint (the sliding strip of the B variant).
 */
function Tile({
  icon: Icon,
  label,
  value,
  hint,
  tone,
  radius,
  compact = false,
}: {
  icon: typeof Zap;
  label: string;
  value: string;
  hint: string;
  tone: "lime" | "lilac" | "blush" | "deep";
  radius: string;
  compact?: boolean;
}) {
  const tones = {
    lime: "bg-revio-lime text-revio-midnight",
    lilac: "bg-revio-lilac text-foreground",
    blush: "bg-revio-blush text-foreground",
    deep: "bg-revio-deep text-white",
  } as const;
  return (
    <div
      className={cn("flex aspect-square flex-col justify-between", compact ? "p-2.5" : "p-3", tones[tone])}
      style={{ borderRadius: radius }}
    >
      <Icon className={compact ? "size-4" : "size-4"} aria-hidden />
      <span>
        <span
          className={cn(
            "block font-heading leading-none font-extrabold tabular-nums",
            compact ? "text-2xl" : "text-3xl",
          )}
        >
          {value}
        </span>
        <span className="mt-1 block text-[10px] font-bold tracking-wide uppercase">{label}</span>
        {compact ? (
          <span className="sr-only">{hint}</span>
        ) : (
          <span
            className={cn(
              "block text-[11px] leading-tight",
              tone === "deep" ? "text-revio-deep-text" : "opacity-80",
            )}
          >
            {hint}
          </span>
        )}
      </span>
    </div>
  );
}

const R = [
  "26px 34px 28px 32px / 32px 26px 34px 28px",
  "34px 26px 32px 28px / 28px 34px 26px 32px",
  "30px 30px 36px 24px / 26px 32px 30px 34px",
  "28px 34px 26px 32px / 34px 28px 32px 26px",
];

/** Four small squares: level, streak, sessions, friends. Two by two on a phone, one row on a computer. */
function Squares({ className }: { className?: string }) {
  return (
    <div className={cn("grid grid-cols-4 gap-2.5 sm:gap-3", className)}>
      <Tile
        icon={Zap}
        label="Niveau"
        value={`${MOCK.level.number}`}
        hint={`${MOCK.level.xp} / ${MOCK.level.next} XP`}
        tone="lime"
        radius={R[0]!}
        compact
      />
      <Tile
        icon={Flame}
        label="Série"
        value={`${MOCK.streak.days} j`}
        hint={`Record : ${MOCK.streak.best} jours`}
        tone="blush"
        radius={R[1]!}
        compact
      />
      <Tile
        icon={Timer}
        label="Séances"
        value={`${MOCK.sessions.count}`}
        hint={`${MOCK.sessions.label} de révision`}
        tone="lilac"
        radius={R[2]!}
        compact
      />
      <Tile
        icon={Users}
        label="Amis"
        value={`${MOCK.friends.count}`}
        hint={`${MOCK.friends.studying} révise en ce moment`}
        tone="deep"
        radius={R[3]!}
        compact
      />
    </div>
  );
}

function Greeting() {
  return (
    <header className="space-y-1">
      <p className="text-sm font-semibold text-revio-text-secondary">Salut, {MOCK.name} !</p>
      <h3 className="font-heading text-3xl leading-[1.05] font-extrabold tracking-[-0.03em]">
        On révise <em className="text-brand-text not-italic">quoi</em> aujourd&apos;hui ?
      </h3>
    </header>
  );
}

/** Big call-to-action card to the simulator. */
function TargetCard({ className }: { className?: string }) {
  return (
    <Link
      href="/notes/simulateur"
      className={cn(
        "relative flex min-h-[150px] flex-col justify-between gap-4 overflow-hidden bg-[image:var(--revio-cta-gradient)] p-5 text-white outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        className,
      )}
      style={{ borderRadius: "38px 30px 42px 34px / 34px 40px 30px 38px" }}
    >
      <span aria-hidden className="absolute -top-8 -right-8 size-32 rounded-full bg-white/15" />
      <Calculator className="size-8" aria-hidden />
      <span>
        <span className="block font-heading text-2xl leading-tight font-extrabold">Quelle note viser ?</span>
        <span className="block text-sm text-white/90">
          Objectif {MOCK.notes.goal} : ce qu&apos;il te faut au prochain contrôle.
        </span>
      </span>
    </Link>
  );
}

function NotesCard({ className }: { className?: string }) {
  return (
    <Link
      href="/notes"
      className={cn(
        "flex min-h-[150px] flex-col justify-between gap-4 bg-revio-lilac p-5 text-foreground outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
        className,
      )}
      style={{ borderRadius: "30px 40px 34px 38px / 40px 32px 38px 30px" }}
    >
      <BookOpenCheck className="size-8 text-brand-text" aria-hidden />
      <span>
        <span className="block font-heading text-2xl leading-tight font-extrabold">Mes notes</span>
        <span className="block text-sm text-revio-text-readable">
          Moyenne <b className="font-heading text-lg text-foreground">{MOCK.notes.average}</b> ·{" "}
          {MOCK.notes.subjects} matières · {MOCK.exam.title} dans {MOCK.exam.inDays} jours
        </span>
      </span>
    </Link>
  );
}

/** A · « Bento » : le salut, quatre petits carrés, puis trois grosses cartes (viser, notes, Focus avec Démarrer). */
export function VariantA() {
  return (
    <div className="space-y-5">
      <Greeting />
      <Squares />
      <div className="grid gap-4 sm:grid-cols-2">
        <TargetCard />
        <NotesCard />
      </div>
      <div
        className="flex flex-col items-center gap-3 bg-revio-blush p-6 text-center"
        style={{ borderRadius: "44px 36px 48px 38px / 38px 46px 36px 44px" }}
      >
        <h4 className="font-heading text-xl font-extrabold">Mode Focus</h4>
        <p className="text-sm text-revio-text-readable">Une séance, un chrono, de l&apos;XP à la fin.</p>
        <StartButton />
      </div>
    </div>
  );
}

/** B · « Focus d'abord » : un énorme Démarrer au centre, les carrés en bande défilante, puis viser et notes. */
export function VariantB() {
  return (
    <div className="space-y-5">
      <Greeting />
      <div
        className="relative grid place-items-center overflow-hidden bg-revio-deep px-4 py-8 text-center text-white"
        style={{ borderRadius: "46px 38px 50px 40px / 40px 48px 38px 46px" }}
      >
        <span aria-hidden className="absolute -top-10 -left-10 size-40 rounded-full bg-white/10" />
        <span aria-hidden className="absolute -right-8 -bottom-10 size-36 rounded-full bg-revio-lime/20" />
        <p className="relative mb-4 text-sm font-semibold text-revio-deep-text">Prêt pour une séance ?</p>
        <div className="relative">
          <StartButton className="!bg-white !text-revio-deep !shadow-[0_10px_0_0_#b9a9f0,0_22px_36px_rgba(0,0,0,0.3)]" />
        </div>
        <p className="relative mt-4 text-xs text-revio-deep-text">
          + 10 XP toutes les 10 minutes, série de {MOCK.streak.days} jours en jeu
        </p>
      </div>
      <div
        tabIndex={0}
        role="region"
        aria-label="Tes chiffres, à faire glisser"
        className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-2 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0"
      >
        <div className="w-[112px] shrink-0 snap-start sm:w-auto">
          <Tile
            icon={Zap}
            label="Niveau"
            value={`${MOCK.level.number}`}
            hint={`${MOCK.level.xp} / ${MOCK.level.next} XP`}
            tone="lime"
            radius={R[0]!}
          />
        </div>
        <div className="w-[112px] shrink-0 snap-start sm:w-auto">
          <Tile
            icon={Flame}
            label="Série"
            value={`${MOCK.streak.days} j`}
            hint={`Record : ${MOCK.streak.best} jours`}
            tone="blush"
            radius={R[1]!}
          />
        </div>
        <div className="w-[112px] shrink-0 snap-start sm:w-auto">
          <Tile
            icon={Timer}
            label="Séances"
            value={`${MOCK.sessions.count}`}
            hint={`${MOCK.sessions.label}`}
            tone="lilac"
            radius={R[2]!}
          />
        </div>
        <div className="w-[112px] shrink-0 snap-start sm:w-auto">
          <Tile
            icon={Users}
            label="Amis"
            value={`${MOCK.friends.count}`}
            hint={`${MOCK.friends.studying} en séance`}
            tone="deep"
            radius={R[3]!}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TargetCard />
        <NotesCard />
      </div>
    </div>
  );
}

/** C · « Ma journée » : trois étapes numérotées (viser, réviser, noter), les carrés en bas, Démarrer collé en bas d'écran. */
export function VariantC() {
  const steps = [
    {
      n: 1,
      title: "Quelle note viser ?",
      text: `Objectif ${MOCK.notes.goal}`,
      href: "/notes/simulateur",
      tone: "bg-[image:var(--revio-cta-gradient)] text-white",
      num: "bg-white text-revio-deep",
    },
    {
      n: 2,
      title: "Réviser avec Focus",
      text: "Un chrono, de l'XP",
      href: "/focus",
      tone: "bg-revio-deep text-white",
      num: "bg-revio-lime text-revio-midnight",
    },
    {
      n: 3,
      title: "Mes notes",
      text: `Moyenne ${MOCK.notes.average}`,
      href: "/notes",
      tone: "bg-revio-lilac text-foreground",
      num: "bg-revio-deep text-white",
    },
  ];
  return (
    <div className="space-y-5">
      <Greeting />
      <ol className="space-y-3">
        {steps.map((s, i) => (
          <li key={s.n}>
            <Link
              href={s.href}
              className={cn(
                "flex items-center gap-4 p-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/60",
                s.tone,
              )}
              style={{
                borderRadius:
                  i % 2 === 0
                    ? "34px 26px 36px 28px / 28px 34px 26px 36px"
                    : "26px 36px 28px 34px / 36px 28px 34px 26px",
              }}
            >
              <span
                aria-hidden
                className={cn(
                  "grid size-12 shrink-0 place-items-center rounded-full font-heading text-2xl font-extrabold",
                  s.num,
                )}
              >
                {s.n}
              </span>
              <span>
                <span className="block font-heading text-xl leading-tight font-extrabold">{s.title}</span>
                <span className="block text-sm opacity-90">{s.text}</span>
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <Squares />
      <div className="sticky bottom-20 z-10 flex justify-center pt-2 sm:static">
        <StartButton />
      </div>
    </div>
  );
}
