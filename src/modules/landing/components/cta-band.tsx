import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SIGNUP_PATH } from "@/lib/routes";
import { LandingSky } from "./motion";
import { Reveal } from "./reveal";

/** The last call, in the app's big violet card with its moving sky (D-106). */
export function CtaBand() {
  return (
    <section aria-labelledby="cta-title" className="px-4 py-16 sm:py-24">
      <Reveal className="mx-auto max-w-5xl">
        <div className="relative isolate overflow-hidden rounded-[36px] bg-[linear-gradient(150deg,#c2187a_0%,#7b2ff7_45%,#332a8f_100%)] px-5 py-14 text-center text-white shadow-[0_40px_80px_-40px_rgb(51_42_143/0.9)] sm:px-10">
          <LandingSky className="-z-10 opacity-60 mix-blend-soft-light" />
          <div className="mx-auto max-w-2xl space-y-5">
            <p aria-hidden className="text-5xl">
              🎯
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
      </Reveal>
    </section>
  );
}
