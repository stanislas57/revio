import type { Metadata } from "next";
import Link from "next/link";
import { MockBadge } from "@/components/states/not-implemented";

export const metadata: Metadata = {
  title: "Revio sur téléphone : variante B",
  description: "La variante B (Terrain de jeu) en application mobile. Prototype, données inventées.",
  robots: { index: false, follow: false },
};

const FRAMES: { label: string; query: string; hint: string }[] = [
  { label: "Première ouverture", query: "ecran=bienvenue", hint: "3 étapes d'un geste" },
  { label: "Notes", query: "ecran=notes", hint: "Moyenne, tuiles, et si…, suppressions" },
  { label: "Réviser", query: "ecran=reviser", hint: "Matière, durée, arbre à gagner" },
  { label: "Séance en cours", query: "ecran=reviser&etat=seance", hint: "L'arbre pousse, plein écran" },
  { label: "Récolte", query: "ecran=reviser&etat=recolte", hint: "Fin de séance" },
  { label: "Forêt", query: "ecran=foret", hint: "Jardin, semaine, arbres rares" },
  { label: "Amis et binôme", query: "ecran=amis", hint: "Duo, rejoindre, encourager" },
];

const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/** Prototype page (not linked from the app): variant B shown in phone frames, each a live, usable app. */
export default async function PhonePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const dark = first((await searchParams).theme) === "dark";
  const theme = dark ? "dark" : "light";
  const app = (q: string) => `/design-system/refonte/telephone/app?${q}&theme=${theme}`;
  return (
    <main className="min-h-dvh bg-[linear-gradient(180deg,#ffffff_0%,#eef5ff_100%)] text-[#1a1030]">
      <div className="mx-auto max-w-7xl space-y-8 px-4 py-10">
        <header className="space-y-3">
          <h1 className="font-heading text-4xl font-black tracking-[-0.04em] sm:text-5xl">
            Revio sur téléphone
          </h1>
          <p className="flex flex-wrap items-center gap-2 text-sm text-[#574e6b]">
            <MockBadge /> Variante B « Terrain de jeu » en application mobile. Chaque téléphone est une vraie
            page utilisable : touche les onglets, lance une séance, supprime une note. Données inventées, rien
            n&apos;est enregistré.
          </p>
          <nav aria-label="Thème et liens" className="flex flex-wrap gap-2">
            {(["light", "dark"] as const).map((t) => (
              <Link
                key={t}
                href={`/design-system/refonte/telephone?theme=${t}`}
                aria-current={theme === t ? "page" : undefined}
                className={
                  theme === t
                    ? "inline-flex min-h-11 items-center rounded-full bg-[#7b2ff7] px-4 text-sm font-semibold text-white"
                    : "inline-flex min-h-11 items-center rounded-full border-2 border-[#dde6f6] bg-white px-4 text-sm font-semibold"
                }
              >
                {t === "light" ? "Clair" : "Sombre"}
              </Link>
            ))}
            <Link
              href={app("ecran=bienvenue")}
              className="inline-flex min-h-11 items-center rounded-full border-2 border-[#7b2ff7] bg-white px-4 text-sm font-semibold text-[#5b1bc4]"
            >
              Ouvrir l&apos;appli en plein écran (sur ton téléphone)
            </Link>
            <Link
              href="/design-system/refonte?v=B"
              className="inline-flex min-h-11 items-center rounded-full border-2 border-[#dde6f6] bg-white px-4 text-sm font-semibold"
            >
              Retour aux 3 variantes
            </Link>
          </nav>
        </header>

        <ul className="space-y-2 sm:hidden" aria-label="Écrans de l'application (liens)">
          {FRAMES.map((f) => (
            <li key={f.query}>
              <Link
                href={app(f.query)}
                className="flex min-h-12 items-center justify-between rounded-2xl border border-[#dde6f6] bg-white px-4 font-semibold"
              >
                {f.label}
                <span className="text-sm font-normal text-[#574e6b]">{f.hint}</span>
              </Link>
            </li>
          ))}
        </ul>

        <ul className="hidden flex-wrap justify-center gap-10 sm:flex" aria-label="Écrans de l'application">
          {FRAMES.map((f) => (
            <li key={f.query} className="space-y-3">
              <div className="relative rounded-[58px] border-[12px] border-[#1a1030] bg-[#1a1030] shadow-[0_30px_60px_-25px_rgba(26,16,48,0.6)]">
                <div
                  aria-hidden
                  className="relative flex h-11 items-center justify-between rounded-t-[46px] px-8 text-sm font-semibold"
                  style={{ background: dark ? "#110c22" : "#ffffff", color: dark ? "#f4f1ff" : "#1a1030" }}
                >
                  <span>9:41</span>
                  <span className="absolute top-2 left-1/2 h-7 w-28 -translate-x-1/2 rounded-full bg-[#1a1030]" />
                  <span>●●● 5G</span>
                </div>
                <iframe
                  src={app(f.query)}
                  title={`Téléphone : ${f.label}`}
                  width={390}
                  height={800}
                  loading="lazy"
                  className="block rounded-b-[46px]"
                  style={{ background: dark ? "#0c1430" : "#eef5ff" }}
                />
              </div>
              <p className="text-center">
                <Link href={app(f.query)} className="font-semibold underline underline-offset-4">
                  {f.label}
                </Link>
                <span className="block text-sm text-[#574e6b]">{f.hint}</span>
              </p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}
