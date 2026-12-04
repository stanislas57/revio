import type { Metadata } from "next";
import Link from "next/link";
import { Plus, Upload } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ChunkyButton } from "@/components/revio/chunky-button";
import { Button } from "@/components/ui/button";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { SubjectsSection } from "@/modules/academic/components/subjects-section";
import { loadNotesOverview } from "@/modules/academic/server/overview";

export const metadata: Metadata = { title: "Matières et notes" };

export default async function SubjectsPage() {
  const data = await loadNotesOverview();
  const n = data.dashboard.activeSubjects.length;
  return (
    <div className="space-y-6 [&_section_h2]:sr-only">
      <div>
        <BackToNotes />
        <PageHeader
          title="Matières et notes"
          description={`${n} matière${n > 1 ? "s" : ""}${data.dashboard.overall !== null ? ` · moyenne générale ${data.dashboard.overall.toFixed(1).replace(".", ",")} (convention de calcul Revio)` : ""}`}
        />
      </div>
      <SubjectsSection data={data} framed={false} />
      <div className="flex flex-wrap gap-2.5">
        <Button
          asChild
          variant="outline"
          className="min-h-12 [border-radius:26px_18px_24px_20px] border-2 border-dashed border-primary px-[18px] text-brand-text"
        >
          <Link href="/notes/importer#importer">
            <Upload aria-hidden /> Importer un relevé
          </Link>
        </Button>
        <ChunkyButton asChild size="lg" className="min-h-12 [border-radius:18px_26px_20px_24px] px-5">
          <Link href="/notes/importer#ajouter-matiere">
            <Plus aria-hidden /> Ajouter une matière
          </Link>
        </ChunkyButton>
      </div>
      <ConventionNote />
    </div>
  );
}
