import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { SIGNUP_PATH } from "@/lib/routes";
import { Button } from "@/components/ui/button";
import { TargetDemo } from "./target-demo";

const LOOP = ["Saisis tes notes", "Vois ta moyenne", "Vise la bonne note", "Révise"];

/**
 * The hero states the app's first use: the average, and the grade to aim for at the next test. The text and
 * the two buttons sit next to a working example (stacked on small screens), then the loop band.
 */
export function Hero() {
  return (
    <section aria-labelledby="hero-title" className="mx-auto max-w-6xl px-4 pt-10 pb-12 sm:pt-16 sm:pb-16">
      <div className="grid items-center gap-10 lg:grid-cols-2">
        <div className="mx-auto max-w-2xl space-y-6 text-center">
          <p className="inline-flex items-center rounded-pill bg-brand-soft px-3 py-1 text-xs font-bold tracking-wide text-brand-soft-foreground uppercase">
            Moyenne et notes à viser
          </p>
          {/* Provisional title, not an official slogan until the founders validate it. */}
          <h1
            id="hero-title"
            className="landing-display text-[2.5rem] leading-[1.02] text-balance sm:text-[3.5rem]"
          >
            Calcule ta moyenne. <em className="block text-brand-text">Sache quelle note viser.</em>
          </h1>
          <p className="mx-auto max-w-xl text-lg text-pretty text-muted-foreground">
            Il te faut combien au prochain contrôle ? Revio le calcule à partir de tes notes, de tes
            coefficients et de l&apos;objectif que tu te fixes pour réussir ton année.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Button asChild size="lg" className="min-h-11 w-full sm:w-auto">
              <Link href={SIGNUP_PATH}>
                Rejoindre la bêta <ArrowUpRight aria-hidden />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline" className="min-h-11 w-full bg-card sm:w-auto">
              <Link href="/demo">Explorer la démo</Link>
            </Button>
          </div>
          <p>
            <Link
              href="/calculateur/note-a-viser"
              className="inline-flex min-h-11 items-center rounded-md px-1 text-sm font-semibold text-brand-text underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
              Calculer ma note à viser, sans compte
            </Link>
          </p>
          <p className="text-sm text-muted-foreground">
            Version de démonstration, en cours de construction. Aucun paiement n&apos;est demandé.
          </p>
        </div>
        <div className="mx-auto w-full max-w-xl">
          <TargetDemo />
        </div>
      </div>

      <ol
        aria-label="La boucle de Revio"
        className="mx-auto mt-10 flex max-w-3xl flex-wrap items-center justify-center gap-x-3 gap-y-2 border-y py-4 text-sm font-extrabold tracking-wide uppercase"
      >
        {LOOP.map((step, i) => (
          <li key={step} className="flex items-center gap-3">
            <span>{step}</span>
            {i < LOOP.length - 1 && (
              <span aria-hidden className="text-revio-primary dark:text-revio-lime">
                ✦
              </span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
