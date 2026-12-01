import type { Metadata } from "next";
import Link from "next/link";
import { SIGNUP_PATH } from "@/lib/routes";
import { RevioLogo } from "@/components/revio/logo";
import { Button } from "@/components/ui/button";
import { PublicTargetCalculator } from "@/modules/academic/components/public-target-calculator";
import { SiteFooter } from "@/modules/landing/components/site-footer";

const TITLE = "Calculateur de note à viser : quelle note pour avoir la moyenne ?";
const DESCRIPTION =
  "Calcule gratuitement la note qu'il te faut au prochain contrôle pour atteindre ta moyenne visée, avec les coefficients. Sans compte, rien n'est enregistré.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: "/calculateur/note-a-viser" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/calculateur/note-a-viser", type: "website" },
};

const FAQ = [
  {
    q: "Comment est calculée la note à viser ?",
    a: "Chaque note est ramenée sur 20, puis Revio fait une moyenne pondérée par les coefficients. On cherche ensuite la plus petite note au prochain contrôle qui fait atteindre la moyenne visée, arrondie au centième supérieur.",
  },
  {
    q: "Est-ce la règle de mon lycée ou de mon université ?",
    a: "Non. C'est une convention Revio, la méthode la plus courante. Ton établissement peut arrondir, compenser entre matières ou appliquer des notes éliminatoires : vérifie son règlement.",
  },
  {
    q: "Mes notes sont-elles enregistrées ?",
    a: "Non. Le calcul se fait dans ton navigateur et rien n'est envoyé. Si tu veux garder tes notes et suivre ton objectif, crée un compte Revio.",
  },
  {
    q: "Et si le résultat dit « pas atteignable » ?",
    a: "Même la note maximale ne suffirait pas sur ce seul contrôle. Il faudra plusieurs évaluations, ou viser une moyenne un peu plus basse pour l'instant.",
  },
];

export default function TargetGradeCalculatorPage() {
  return (
    <div id="top" className="flex min-h-screen flex-col">
      <header className="border-b">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-4 px-4">
          <Link
            href="/"
            className="-mx-1 inline-flex min-h-11 items-center rounded-md px-1 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            <RevioLogo className="text-[1.75rem]" />
          </Link>
          <Button asChild variant="ghost" size="sm" className="ml-auto">
            <Link href="/connexion">Se connecter</Link>
          </Button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-10 px-4 py-8">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight">Quelle note viser au prochain contrôle ?</h1>
          <p className="text-muted-foreground">
            Entre tes notes et leurs coefficients, ta moyenne visée et le coefficient du prochain contrôle :
            le calculateur te dit la note minimale à obtenir. Gratuit, sans compte.
          </p>
        </div>

        <PublicTargetCalculator />

        <section className="space-y-3" aria-labelledby="exemple">
          <h2 id="exemple" className="text-xl font-semibold">
            Exemple
          </h2>
          <p className="text-muted-foreground">
            Tu as 8/20 (coefficient 1) et 11/20 (coefficient 2) : ta moyenne est de (8 + 11 × 2) ÷ 3 = 10.
            Pour atteindre 12 avec un contrôle de coefficient 2, il faut une note <em>n</em> telle que (8 + 11
            × 2 + <em>n</em> × 2) ÷ 5 = 12, soit <strong>15/20</strong>.
          </p>
          <Link
            href="/guides/calculer-moyenne-coefficients"
            className="inline-flex min-h-11 items-center rounded-md font-medium underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
          >
            Comment calculer sa moyenne avec des coefficients
          </Link>
        </section>

        <section className="space-y-4" aria-labelledby="faq">
          <h2 id="faq" className="text-xl font-semibold">
            Questions fréquentes
          </h2>
          <dl className="space-y-4">
            {FAQ.map((item) => (
              <div key={item.q} className="space-y-1">
                <dt className="font-medium">{item.q}</dt>
                <dd className="text-muted-foreground">{item.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="space-y-3 rounded-lg border p-5" aria-labelledby="garder">
          <h2 id="garder" className="text-lg font-semibold">
            Garder tes notes et ton objectif
          </h2>
          <p className="text-muted-foreground">
            Avec un compte Revio, tes notes restent privées et la note à viser se recalcule à chaque nouvelle
            note.
          </p>
          <Button asChild className="min-h-11">
            <Link href={SIGNUP_PATH}>Créer un compte</Link>
          </Button>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
