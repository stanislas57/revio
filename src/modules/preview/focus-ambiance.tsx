import Link from "next/link";
import { ChevronLeft, CloudRain, Coffee, Library, TreePine, AudioLines, VolumeX } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { cn } from "@/lib/utils";
import { PreviewBanner } from "./shared";

const SOUNDS = [
  { name: "Pluie", icon: CloudRain, on: true },
  { name: "Bibliothèque", icon: Library },
  { name: "Café", icon: Coffee },
  { name: "Forêt", icon: TreePine },
  { name: "Bruit blanc", icon: AudioLines },
  { name: "Silence", icon: VolumeX },
] as const;

/** Mock-up of the ambiance screen of Focus (D-58). Revio plays no sound yet: every control is switched off. */
export function PreviewFocusAmbiance() {
  return (
    <>
      <PageHeader title="Aperçu : ambiance sonore" description="Le son d'ambiance pendant une séance." />
      <PreviewBanner>
        Revio ne joue aucun son pour l&apos;instant : les commandes ci-dessous sont éteintes.
      </PreviewBanner>
      <div className="mx-auto max-w-sm space-y-6 [border-radius:40px_34px_44px_36px/36px_42px_34px_40px] bg-revio-midnight p-6 text-white">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/focus"
            aria-label="Retour à Focus"
            className="grid size-11 place-items-center rounded-full border border-white/20 outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </Link>
          <h2 className="mr-auto font-heading text-2xl font-extrabold">Ambiance</h2>
          <span className="rounded-full bg-white/10 px-3 py-1.5 text-sm font-bold tabular-nums">
            <span aria-hidden className="mr-2 inline-block size-2 rounded-full bg-revio-social" />
            21:05
          </span>
        </div>
        <svg viewBox="0 0 300 80" aria-hidden className="h-20 w-full">
          <path
            d="M0 40 C 40 0, 70 80, 110 40 S 180 0, 220 40 S 280 80, 300 30"
            fill="none"
            stroke="#7b2ff7"
            strokeWidth="4"
          />
          <path
            d="M0 44 C 40 10, 70 70, 110 44 S 180 10, 220 44 S 280 70, 300 36"
            fill="none"
            stroke="#e11d8f"
            strokeWidth="3"
          />
        </svg>
        <div className="space-y-1 text-center">
          <p className="font-heading text-3xl font-extrabold">Pluie sur la vitre</p>
          <p className="text-sm text-white/70">Une pluie régulière, sans orage.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          {SOUNDS.map((s, i) => (
            <button
              key={s.name}
              type="button"
              disabled
              aria-pressed={"on" in s}
              className={cn(
                "flex min-h-24 flex-col items-center justify-center gap-2 p-3 font-heading text-sm font-bold disabled:cursor-not-allowed",
                i % 2
                  ? "[border-radius:28px_22px_26px_24px/24px_28px_22px_26px]"
                  : "[border-radius:22px_28px_24px_26px/28px_22px_26px_24px]",
                "on" in s ? "bg-white text-revio-midnight" : "bg-white/10 text-white",
              )}
            >
              <s.icon className="size-6" aria-hidden />
              {s.name}
            </button>
          ))}
        </div>
        <div className="space-y-2">
          <label className="flex justify-between text-sm font-bold" htmlFor="volume">
            Volume <span className="font-normal text-white/70">60 %</span>
          </label>
          <input
            id="volume"
            type="range"
            disabled
            defaultValue={60}
            className="h-11 w-full accent-revio-social"
          />
        </div>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" disabled defaultChecked className="size-5" /> Couper le son à la fin de la
          session
        </label>
        <label className="flex min-h-11 items-center gap-3 text-sm">
          <input type="checkbox" disabled className="size-5" /> Baisser le son pendant les pauses
        </label>
        <Link
          href="/focus"
          className="flex min-h-14 items-center justify-center rounded-full bg-white font-heading text-base font-bold text-revio-midnight outline-none focus-visible:ring-[3px] focus-visible:ring-white/60"
        >
          Retour au minuteur
        </Link>
      </div>
    </>
  );
}
