import Link from "next/link";
import { Heart, X } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { PreviewBanner } from "./shared";

/** Mock-up of « Focus à deux » (D-58). The buddy's session and the shared timer do not exist yet: everything here is invented. */
export function PreviewFocus() {
  return (
    <>
      <PageHeader title="Aperçu : focus à deux" description="Le vrai chronomètre est sur la page Focus." />
      <PreviewBanner>
        Réviser en même temps qu&apos;un ami n&apos;existe pas encore dans Revio : les deux personnes, le
        minuteur et la série à deux sont inventés.
      </PreviewBanner>
      <div className="mx-auto max-w-sm overflow-hidden [border-radius:40px_34px_44px_36px/36px_42px_34px_40px]">
        <div className="space-y-4 bg-revio-lilac px-6 pt-6 pb-24 text-center">
          <div className="flex items-center justify-between">
            <Link
              href="/focus"
              aria-label="Fermer l'aperçu"
              className="grid size-11 place-items-center rounded-full bg-background outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              <X className="size-5" aria-hidden />
            </Link>
            <h2 className="mr-auto ml-4 font-heading text-xl font-extrabold">Focus à deux</h2>
          </div>
          <div className="mx-auto grid size-28 place-items-center rounded-full border-8 border-white/80 bg-[#fde4f2] font-heading text-3xl font-extrabold text-[#1a1030]">
            SA
          </div>
          <div>
            <p className="font-heading text-2xl font-extrabold">Sarah</p>
            <p className="text-sm text-revio-text-readable">Chimie · Les acides et les bases</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2 text-sm font-bold">
            <span className="rounded-full bg-background px-3 py-1">22 cartes</span>
            <span className="rounded-full bg-background px-3 py-1">concentrée depuis 8 min</span>
          </div>
        </div>
        <div className="relative space-y-4 bg-revio-midnight px-6 pt-16 pb-6 text-white">
          <div className="absolute -top-12 left-1/2 grid w-48 -translate-x-1/2 place-items-center [border-radius:55%_45%_52%_48%/48%_54%_46%_52%] bg-white px-4 py-5 text-center text-[#1a1030] shadow-lg">
            <span className="text-xs text-[#574e6b]">Ensemble</span>
            <span className="font-heading text-4xl font-extrabold tabular-nums">16:40</span>
            <span className="text-xs font-bold text-revio-social-text">Série à deux · 12 j</span>
          </div>
          <div className="flex items-center gap-4">
            <span className="grid size-16 shrink-0 place-items-center rounded-full border-4 border-primary bg-[#e4d4ff] font-heading text-lg font-extrabold text-[#1a1030]">
              IN
            </span>
            <div className="min-w-0">
              <p className="font-heading text-2xl font-extrabold">Toi</p>
              <p className="text-sm text-white/70">Chimie · même fiche que Sarah</p>
              <p className="mt-1 flex flex-wrap gap-2 text-xs font-bold">
                <span className="rounded-full bg-white/10 px-2.5 py-1">18 cartes</span>
                <span className="rounded-full bg-revio-lime px-2.5 py-1 text-revio-midnight">
                  +30 XP à la fin (exemple)
                </span>
              </p>
            </div>
          </div>
          <p className="text-sm text-white/80">
            Vous révisez la même fiche en même temps. La session s&apos;arrête pour vous deux à la fin du
            minuteur.
          </p>
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              disabled
              className="flex min-h-14 flex-[1.4] items-center justify-center gap-2 rounded-full bg-[image:var(--revio-cta-gradient)] font-heading text-base font-bold text-white disabled:opacity-60"
            >
              <Heart className="size-5 fill-current" aria-hidden /> Encourager Sarah
            </button>
            <button
              type="button"
              disabled
              className="min-h-14 flex-1 rounded-full border border-white/25 font-heading text-base font-bold disabled:opacity-60"
            >
              Pause commune
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
