import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import type { CSSProperties } from "react";
import { SIGNUP_PATH } from "@/lib/routes";
import { LandingSky } from "./motion";
import { Reveal } from "./reveal";

/** The last call, in the app's big violet card with its moving sky (D-106) and a light that turns around it (D-114). */
export function CtaBand() {
  return (
    <section aria-labelledby="cta-title" className="px-4 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-5xl">
        <div className="relative isolate rounded-[38px] p-[2px]">
          {/* A light that turns around the card (decorative, pausable). */}
          <div aria-hidden className="absolute inset-0 -z-10 overflow-hidden rounded-[38px]">
            <div className="landing-spin absolute top-1/2 left-1/2 aspect-square w-[160%] -translate-x-1/2 -translate-y-1/2 bg-[conic-gradient(from_0deg,transparent_0%,#a99bff_12%,#c6f432_18%,transparent_30%,transparent_55%,#a99bff_68%,transparent_80%)]" />
          </div>
          <div className="relative isolate overflow-hidden rounded-[36px] bg-[linear-gradient(150deg,#7b2ff7_0%,#5b1bc4_55%,#332a8f_100%)] px-5 py-14 text-center text-white shadow-[0_40px_80px_-40px_rgb(51_42_143/0.9)] sm:px-10">
            <LandingSky className="-z-10 opacity-60 mix-blend-soft-light" />
            <div className="mx-auto max-w-2xl space-y-5">
              <p aria-hidden className="text-5xl">
                <span
                  className="landing-float inline-block"
                  style={{ "--d": "4s", "--r": "-8deg" } as CSSProperties}
                >
                  🎯
                </span>
              </p>
              <h2 id="cta-title" className="landing-display text-4xl text-white sm:text-5xl">
                Quelle note <em className="text-revio-lime not-italic">te faut-il ?</em>
              </h2>
              <p className="text-[#f1ecff]">
                Crée un compte avec ton adresse e-mail, saisis tes notes et fixe ton objectif. Aucun paiement
                n&apos;est demandé.
              </p>
              <Link
                href={SIGNUP_PATH}
                className="landing-shine landing-pulse relative inline-flex min-h-14 w-full items-center justify-center gap-2 overflow-hidden rounded-2xl bg-revio-lime px-8 font-heading text-lg font-black text-revio-midnight transition-transform outline-none hover:-translate-y-1 hover:scale-[1.03] focus-visible:ring-[3px] focus-visible:ring-white/70 motion-reduce:transition-none sm:w-auto"
              >
                Rejoindre la bêta <ArrowUpRight className="size-5" aria-hidden />
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
