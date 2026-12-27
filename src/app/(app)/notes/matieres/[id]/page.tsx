import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { ImportedReports } from "@/modules/academic/components/imported-reports";
import { SubjectCard } from "@/modules/academic/components/subject-card";
import { idSchema } from "@/modules/academic/schemas";
import { listImports } from "@/modules/academic/server/imports";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Matière" };

/**
 * One subject (D-97): its grades (add, edit, delete), its goal, the subject itself (edit, archive, delete), and the
 * imported reports that touched it, each deleted in one click.
 */
export default async function SubjectPage({ params }: PageProps<"/notes/matieres/[id]">) {
  await requireUser();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const [snapshot, imports] = await Promise.all([
    getAcademicSnapshot(),
    // A convenience: a failure to read the reports never hides the subject.
    listImports().catch((e: unknown) => {
      console.error("[imports] list failed", e);
      return [];
    }),
  ]);
  const subject = snapshot.subjects.find((s) => s.id === id);
  if (!subject) notFound();
  // The same colour as its tile on « Mes notes », which lists the active subjects.
  const active = snapshot.subjects.filter((s) => !s.archived);
  const tint = Math.max(0, active.indexOf(subject));
  const mine = imports.filter(
    (i) =>
      i.createdSubjects.some((s) => s.id === subject.id) ||
      i.addedGrades.some((a) => a.subjectName === subject.name),
  );
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/notes"
          className="mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-semibold text-brand-text outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" aria-hidden /> Mes notes
        </Link>
        <PageHeader title={subject.name} description="Tes notes dans cette matière" />
      </div>
      <SubjectCard subject={subject} tint={tint} target={snapshot.targetAverage} />
      <ImportedReports imports={mine} title="Relevés importés de cette matière" id="releves-matiere-title" />
      <ConventionNote />
    </div>
  );
}
