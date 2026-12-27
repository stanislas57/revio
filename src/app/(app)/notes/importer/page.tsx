import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AddSubjectForm } from "@/modules/academic/components/add-subject-form";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { DocumentImport } from "@/modules/academic/components/document-import";
import { ImportPanels } from "@/modules/academic/components/import-panels";
import { ImportedReports } from "@/modules/academic/components/imported-reports";
import { listImports } from "@/modules/academic/server/imports";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Importer ou ajouter une matière" };

export default async function ImportPage() {
  await requireUser();
  // The list is a convenience: a failure to read it never blocks importing or adding.
  const imports = await listImports().catch((e: unknown) => {
    console.error("[imports] list failed", e);
    return [];
  });
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <BackToNotes />
        <PageHeader title="Importer ou ajouter des matières" />
      </div>
      <ImportPanels
        importPanel={<DocumentImport />}
        addPanel={
          <section
            id="ajouter-matiere"
            aria-labelledby="ajouter-titre"
            className="scroll-mt-20 [border-radius:44px_34px_48px_38px/38px_46px_34px_44px] border bg-card p-6 shadow-[0_18px_44px_rgba(123,47,247,0.07)]"
          >
            <h2 id="ajouter-titre" className="font-heading text-2xl font-bold">
              Ajouter une matière
            </h2>
            <p className="mb-4 text-sm text-revio-text-readable">
              À la main, si elle n&apos;est pas sur ton bulletin.
            </p>
            <AddSubjectForm />
          </section>
        }
      />
      <ImportedReports imports={imports} />
    </div>
  );
}
