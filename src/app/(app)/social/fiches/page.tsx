import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { SheetForm } from "@/modules/social/components/sheet-form";
import { sheetSummary } from "@/modules/social/domain/sheets";
import { userLabel } from "@/modules/social/domain/names";
import { listSheets } from "@/modules/social/server/sheets";

export const metadata: Metadata = { title: "Fiches" };

export default async function SheetsPage() {
  const sheets = await listSheets();
  return (
    <>
      <Link
        href="/social"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Retour au social
      </Link>
      <PageHeader title="Fiches" description="Tes fiches de révision et celles de tes amis." />
      <div className="mx-auto max-w-xl space-y-6">
        {sheets.length > 0 ? (
          <ul className="space-y-2" aria-label="Fiches">
            {sheets.map((s) => (
              <li key={s.id}>
                <Link
                  href={`/social/fiches/${s.id}`}
                  className="block min-h-11 rounded-3xl border bg-card px-4 py-3 outline-none hover:bg-brand-soft focus-visible:ring-[3px] focus-visible:ring-ring/50"
                >
                  <strong className="block break-words">{s.title}</strong>
                  <span className="block text-sm text-revio-text-readable">
                    {s.isMine ? "Ta fiche" : userLabel(s.author)} · {sheetSummary(s)}
                    {s.reviewedByMe ? " · déjà révisée" : ""}
                    {s.hidden ? " · masquée après des signalements" : ""}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-center text-sm text-revio-text-readable">
            Aucune fiche pour l&apos;instant. Écris la première.
          </p>
        )}
        <SheetForm />
      </div>
    </>
  );
}
