"use client";

import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { MotionConfig } from "motion/react";
import { MockBadge } from "@/components/states/not-implemented";
import { cn } from "@/lib/utils";
import { SectionTitle } from "./kit";
import { FocusDemo } from "./focus";
import { NotesDemo } from "./notes";
import { SocialDemo } from "./social";
import { THEMES, type ThemeName } from "./theme";
import { ThemeDemo } from "./theme-demo";
import { RENAMES, VARIANT_INFO, VARIANTS, type Variant } from "./variants";
import { WelcomeDemo } from "./welcome";

export function vars(name: ThemeName): CSSProperties {
  const t = THEMES[name];
  return {
    "--rf-surface": t.surface,
    "--rf-surface-tint": t.surfaceTint,
    "--rf-line": t.line,
    "--rf-text": t.text,
    "--rf-muted": t.muted,
    "--rf-violet-text": t.violetText,
    "--rf-magenta-text": t.magentaText,
    background: `linear-gradient(180deg, ${t.bgTop} 0%, ${t.bgTop} 8%, ${t.bgBottom} 100%)`,
    color: t.text,
  } as CSSProperties;
}

export function Refonte({ variant, theme }: { variant: Variant; theme: ThemeName }) {
  const info = VARIANT_INFO[variant];
  const href = (v: Variant, th: ThemeName) => `/design-system/refonte?v=${v}&theme=${th}`;
  return (
    <MotionConfig reducedMotion="user">
      <div className={cn("min-h-dvh overflow-x-clip", theme === "dark" && "dark")} style={vars(theme)}>
        <main className="mx-auto max-w-6xl space-y-14 px-4 pt-8 pb-28">
          <header className="space-y-4">
            <h1 className="font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">
              Revio, en plus clair et plus vivant
            </h1>
            <p className="flex flex-wrap items-center gap-2 text-sm text-[var(--rf-muted)]">
              <MockBadge /> Prototype à choisir, avec des données inventées. Rien n&apos;est appliqué dans
              l&apos;app. Les boutons d&apos;action (ajouter, rejoindre, inviter) ne font rien ; les
              suppressions et l&apos;annulation sont simulées dans la page.
            </p>
            <nav aria-label="Variantes et thème" className="flex flex-wrap items-center gap-2">
              {VARIANTS.map((v) => (
                <Pill key={v} href={href(v, theme)} active={v === variant}>
                  {v} · {VARIANT_INFO[v].name}
                </Pill>
              ))}
              <span className="mx-1 h-6 w-px bg-[var(--rf-line)]" aria-hidden />
              <Pill href={href(variant, "light")} active={theme === "light"}>
                Clair
              </Pill>
              <Pill href={href(variant, "dark")} active={theme === "dark"}>
                Sombre
              </Pill>
              <span className="mx-1 h-6 w-px bg-[var(--rf-line)]" aria-hidden />
              <Pill href="/design-system/refonte/telephone" active={false}>
                📱 B sur téléphone
              </Pill>
            </nav>
          </header>

          <section aria-labelledby="rf-summary" className="grid gap-5 lg:grid-cols-3">
            <div className="space-y-2 lg:col-span-3">
              <p className="text-xs font-bold tracking-[0.14em] text-[var(--rf-violet-text)] uppercase">
                Variante {variant}
              </p>
              <h2 id="rf-summary" className="font-heading text-3xl font-black tracking-[-0.03em]">
                {info.name}
              </h2>
              <p className="max-w-3xl text-[var(--rf-muted)]">{info.pitch}</p>
            </div>
            <InfoList title="Ce qui change" items={info.changes} />
            <InfoList title="Ce qui quitte le premier plan" items={info.hidden} />
            <div className="space-y-2 rounded-[24px] border border-[var(--rf-line)] bg-[var(--rf-surface)] p-5">
              <h3 className="font-heading text-lg font-bold">Estimation pour la coder</h3>
              <p className="text-sm text-[var(--rf-muted)]">{info.estimate}</p>
            </div>
          </section>

          <section aria-labelledby="rf-welcome" className="space-y-5">
            <div id="rf-welcome">
              <SectionTitle
                kicker="1 · Première visite"
                title="Comprendre Revio en quelques secondes"
                hint="Ce qu'un nouvel inscrit voit avant d'avoir la moindre donnée."
              />
            </div>
            <WelcomeDemo variant={variant} />
          </section>

          <section aria-labelledby="rf-notes" className="space-y-5">
            <div id="rf-notes">
              <SectionTitle
                kicker="2 · Notes (rôle premier)"
                title="Moyennes, note à viser, et si j'avais 14 ?"
                hint="Essaie : touche la corbeille d'une note, « Supprimer la matière » ou « Supprimer mon relevé ». Une confirmation dit ce qui est effacé, puis 6 secondes pour annuler."
              />
            </div>
            <NotesDemo key={variant} variant={variant} />
          </section>

          <section aria-labelledby="rf-focus" className="space-y-5">
            <div id="rf-focus">
              <SectionTitle
                kicker="3 · Réviser et forêt"
                title="Lancer une séance, faire pousser un arbre"
                hint="Choisis une matière et une durée, lance : l'arbre grandit avec les minutes (aperçu accéléré, 1 s = 1 min) puis rejoint ta forêt. Arrêter avant la fin ne fait mourir que l'arbre en cours."
              />
            </div>
            <FocusDemo key={variant} variant={variant} />
          </section>

          <section aria-labelledby="rf-social" className="space-y-5">
            <div id="rf-social">
              <SectionTitle
                kicker="4 · Social"
                title="Le Binôme au premier plan"
                hint="Série à deux, rejoindre une séance, encourager en un geste, prochain rendez-vous. Aucune note ni matière visible par un autre, aucun compteur public."
              />
            </div>
            <SocialDemo key={variant} variant={variant} />
          </section>

          <section aria-labelledby="rf-theme" className="space-y-5">
            <div id="rf-theme">
              <SectionTitle
                kicker="5 · Thème (commun aux 3 variantes)"
                title="Blanc qui dérive vers un bleu très pâle"
                hint="Contrastes mesurés (WCAG 2), arrondis vers le bas. Les animations s'arrêtent quand le mouvement réduit est demandé par le système."
              />
            </div>
            <ThemeDemo />
          </section>

          <section aria-labelledby="rf-renames" className="space-y-4">
            <h2 id="rf-renames" className="font-heading text-2xl font-black tracking-[-0.03em]">
              Renommages proposés (les 3 variantes)
            </h2>
            <ul className="grid gap-2 sm:grid-cols-2">
              {RENAMES.map((r) => (
                <li
                  key={r.before}
                  className="rounded-2xl border border-[var(--rf-line)] bg-[var(--rf-surface)] p-3 text-sm"
                >
                  <span className="text-[var(--rf-muted)] line-through">{r.before}</span>
                  <span aria-hidden> → </span>
                  <span className="sr-only"> devient </span>
                  <strong>{r.after}</strong>
                </li>
              ))}
            </ul>
          </section>
        </main>
      </div>
    </MotionConfig>
  );
}

function Pill({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      scroll={false}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border-2 px-4 text-sm font-semibold outline-none focus-visible:ring-4 focus-visible:ring-[#7b2ff7]/40",
        active
          ? "border-[#7b2ff7] bg-[#7b2ff7] text-white"
          : "border-[var(--rf-line)] bg-[var(--rf-surface)] text-[var(--rf-text)]",
      )}
    >
      {children}
    </Link>
  );
}

function InfoList({ title, items }: { title: string; items: string[] }) {
  return (
    <div className="space-y-2 rounded-[24px] border border-[var(--rf-line)] bg-[var(--rf-surface)] p-5">
      <h3 className="font-heading text-lg font-bold">{title}</h3>
      <ul className="list-disc space-y-1.5 pl-5 text-sm text-[var(--rf-muted)]">
        {items.map((i) => (
          <li key={i}>{i}</li>
        ))}
      </ul>
    </div>
  );
}
