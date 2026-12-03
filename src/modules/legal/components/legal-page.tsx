import type { Metadata } from "next";
import Link from "next/link";
import { RevioLogo } from "@/components/revio/logo";
import { Button } from "@/components/ui/button";
import { isLegalDraft, LEGAL_UPDATED_ON, PUBLISHER } from "../domain/publisher";
import { LegalLinks } from "./legal-links";

export function legalMetadata(title: string, description: string, path: string): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    // A draft must not show up in search results.
    robots: isLegalDraft(PUBLISHER) ? { index: false, follow: true } : undefined,
  };
}

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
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

      <main className="mx-auto w-full max-w-3xl flex-1 space-y-8 px-4 py-8 break-words">
        <div className="space-y-3">
          <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
          <p className="text-sm text-muted-foreground">Dernière mise à jour : {LEGAL_UPDATED_ON}.</p>
          {isLegalDraft(PUBLISHER) && (
            <p role="note" className="rounded-lg border border-dashed p-4 text-sm">
              <strong>Brouillon.</strong> Ce texte n&apos;est pas finalisé : des informations sur
              l&apos;éditeur manquent et il n&apos;a pas été relu par un juriste.
            </p>
          )}
        </div>
        {children}
      </main>

      <footer className="border-t py-4">
        <LegalLinks className="mx-auto max-w-3xl px-4" />
      </footer>
    </div>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 text-muted-foreground [&_a]:underline [&_a]:underline-offset-4 [&_li]:ml-5 [&_li]:list-disc [&_strong]:text-foreground [&_ul]:space-y-1">
      <h2 className="text-xl font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}
