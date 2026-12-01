import type { Metadata } from "next";
import Link from "next/link";
import { RevioLogo } from "@/components/revio/logo";
import { Button } from "@/components/ui/button";
import { SiteFooter } from "@/modules/landing/components/site-footer";

const PATH = "/guides/calculer-moyenne-coefficients";
const TITLE = "Comment calculer sa moyenne avec des coefficients (exemples)";
const DESCRIPTION =
  "La formule de la moyenne pondérée, un exemple pas à pas avec des notes sur 20, sur 10 et sur 60, puis la moyenne générale entre plusieurs matières.";

export const metadata: Metadata = {
  title: { absolute: TITLE },
  description: DESCRIPTION,
  alternates: { canonical: PATH },
  openGraph: { title: TITLE, description: DESCRIPTION, url: PATH, type: "article" },
};

const LINK_CLASS =
  "rounded-sm font-medium text-foreground underline underline-offset-4 outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50";

// Invented grades, labelled as such on the page. The results follow src/modules/academic/domain/weighted-average.ts.
const EXAMPLE_ROWS = [
  { name: "Contrôle", raw: "12/20", on20: "12", coef: "1", weighted: "12" },
  { name: "Quiz", raw: "8/10", on20: "16", coef: "1", weighted: "16" },
  { name: "Partiel", raw: "33/60", on20: "11", coef: "3", weighted: "33" },
];

function Formula({ children }: { children: React.ReactNode }) {
  return <p className="rounded-md bg-muted p-4 font-medium">{children}</p>;
}

export default function WeightedAverageGuidePage() {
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
          <h1 className="text-3xl font-semibold tracking-tight">
            Comment calculer sa moyenne avec des coefficients
          </h1>
          <p className="text-lg">
            Ramène chaque note sur 20, multiplie-la par son coefficient, additionne les résultats, puis divise
            par la somme des coefficients.
          </p>
          <p className="text-sm text-muted-foreground">
            La méthode de ce guide est une convention Revio, pas la règle officielle d&apos;un établissement.
          </p>
          <p className="text-sm text-muted-foreground">
            Mis à jour le <time dateTime="2026-12-01">1er décembre 2026</time>.
          </p>
        </div>

        <section className="space-y-3" aria-labelledby="formule">
          <h2 id="formule" className="text-xl font-semibold">
            La formule de la moyenne pondérée
          </h2>
          <Formula>Moyenne = somme des (note sur 20 × coefficient) ÷ somme des coefficients</Formula>
          <p className="text-muted-foreground">
            Un coefficient indique le poids d&apos;une note : une note de coefficient 3 compte trois fois plus
            qu&apos;une note de coefficient 1. Une note de coefficient 0 ne change pas la moyenne. Si tous les
            coefficients valent 0, il n&apos;y a pas de moyenne à calculer.
          </p>
        </section>

        <section className="space-y-3" aria-labelledby="baremes">
          <h2 id="baremes" className="text-xl font-semibold">
            Et si les notes ne sont pas toutes sur 20 ?
          </h2>
          <p className="text-muted-foreground">
            Avant d&apos;appliquer les coefficients, mets toutes les notes sur la même échelle :
          </p>
          <Formula>Note sur 20 = note obtenue ÷ barème × 20</Formula>
          <p className="text-muted-foreground">
            Par exemple, 7/10 devient 7 ÷ 10 × 20 = 14/20. Le barème et le coefficient sont deux choses
            différentes : un devoir noté sur 60 ne pèse pas forcément plus qu&apos;un devoir noté sur 10. Dans
            la convention Revio, seul le coefficient donne le poids.
          </p>
        </section>

        <section className="space-y-4" aria-labelledby="exemple">
          <h2 id="exemple" className="text-xl font-semibold">
            Exemple pas à pas avec trois barèmes
          </h2>
          <p className="text-muted-foreground">
            Voici trois notes dans une même matière, le droit (données d&apos;exemple).
          </p>
          <table className="w-full text-left text-sm tabular-nums">
            <caption className="sr-only">Notes d&apos;exemple ramenées sur 20 puis pondérées</caption>
            <thead>
              <tr className="border-b align-bottom">
                <th scope="col" className="py-2 pr-2 font-medium">
                  Évaluation
                </th>
                <th scope="col" className="py-2 pr-2 font-medium">
                  Note
                </th>
                <th scope="col" className="py-2 pr-2 font-medium">
                  Sur 20
                </th>
                <th scope="col" className="py-2 pr-2 font-medium">
                  Coef.
                </th>
                <th scope="col" className="py-2 font-medium">
                  Sur 20 × coef.
                </th>
              </tr>
            </thead>
            <tbody>
              {EXAMPLE_ROWS.map((row) => (
                <tr key={row.name} className="border-b">
                  <th scope="row" className="py-2 pr-2 font-normal">
                    {row.name}
                  </th>
                  <td className="py-2 pr-2">{row.raw}</td>
                  <td className="py-2 pr-2">{row.on20}</td>
                  <td className="py-2 pr-2">{row.coef}</td>
                  <td className="py-2">{row.weighted}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ol className="list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>Ramène sur 20 : 8/10 devient 16/20 et 33/60 devient 11/20.</li>
            <li>Multiplie par les coefficients et additionne : 12 + 16 + 33 = 61.</li>
            <li>Additionne les coefficients : 1 + 1 + 3 = 5.</li>
            <li>
              Divise : 61 ÷ 5 = <strong className="text-foreground">12,2/20</strong>.
            </li>
          </ol>
          <p className="text-muted-foreground">
            Sans les coefficients, tu trouverais (12 + 16 + 11) ÷ 3 = 13/20. L&apos;écart vient du partiel,
            qui compte trois fois plus que chacune des deux autres notes.
          </p>
        </section>

        <section className="space-y-3" aria-labelledby="generale">
          <h2 id="generale" className="text-xl font-semibold">
            De la moyenne d&apos;une matière à la moyenne générale
          </h2>
          <p className="text-muted-foreground">
            La convention Revio calcule d&apos;abord la moyenne de chaque matière avec les coefficients des
            notes. Elle recommence ensuite entre les matières, cette fois avec les coefficients des matières.
          </p>
          <p className="text-muted-foreground">
            Toujours avec des données d&apos;exemple : 12,2 en droit (coefficient de matière 4) et 14 en
            marketing (coefficient de matière 2).
          </p>
          <Formula>(12,2 × 4 + 14 × 2) ÷ (4 + 2) = 76,8 ÷ 6 = 12,8/20</Formula>
          <p className="text-muted-foreground">
            Une matière sans note, ou de coefficient 0, n&apos;entre pas dans ce calcul. La même méthode sert
            pour un groupe de matières, comme une UE ou un semestre. Évite d&apos;arrondir en cours de route :
            arrondis seulement le résultat affiché.
          </p>
        </section>

        <section className="space-y-3" aria-labelledby="etablissement">
          <h2 id="etablissement" className="text-xl font-semibold">
            Ce qui peut changer selon ton établissement
          </h2>
          <p className="text-muted-foreground">
            Ton établissement peut appliquer d&apos;autres règles. Les points à vérifier :
          </p>
          <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
            <li>les arrondis, et le moment où ils sont appliqués ;</li>
            <li>la compensation entre matières, UE ou semestres ;</li>
            <li>les notes éliminatoires ou les seuils minimaux ;</li>
            <li>la façon de compter les rattrapages et les absences ;</li>
            <li>les bonus, ou les notes écartées du calcul.</li>
          </ul>
          <p className="text-muted-foreground">
            Revio ne tient pas compte de ces règles. Pour un résultat qui engage ton année, c&apos;est le
            règlement de ton établissement et son relevé de notes qui font foi.
          </p>
        </section>

        <section className="space-y-3 rounded-lg border p-5" aria-labelledby="viser">
          <h2 id="viser" className="text-lg font-semibold">
            Quelle note viser au prochain contrôle ?
          </h2>
          <p className="text-muted-foreground">
            Reprends l&apos;exemple de droit : pour passer de 12,2 à 13 avec un examen de coefficient 5, il
            faut une note <em>n</em> sur 20 telle que (61 + <em>n</em> × 5) ÷ 10 = 13, soit 13,8/20. Le
            calculateur fait ce calcul avec tes notes, pour un seul prochain contrôle à la fois, sans compte.
          </p>
          <Button asChild className="h-auto min-h-11 whitespace-normal">
            <Link href="/calculateur/note-a-viser">Calculer ma note à viser</Link>
          </Button>
          <p className="text-sm text-muted-foreground">
            Pour garder tes notes d&apos;une fois sur l&apos;autre, tu peux aussi{" "}
            <Link href="/connexion" className={LINK_CLASS}>
              créer un compte Revio
            </Link>
            .
          </p>
        </section>
      </main>

      <SiteFooter />
    </div>
  );
}
