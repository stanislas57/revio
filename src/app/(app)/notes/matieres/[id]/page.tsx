import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { SubjectCard } from "@/modules/academic/components/subject-card";
import { idSchema } from "@/modules/academic/schemas";
import { getAcademicSnapshot } from "@/modules/academic/server/queries";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Matière" };

/** One subject: its grades (add, edit, delete), its goal, and the subject itself (edit, archive, delete). */
export default async function SubjectPage({ params }: PageProps<"/notes/matieres/[id]">) {
  await requireUser();
  const { id } = await params;
  if (!idSchema.safeParse(id).success) notFound();
  const snapshot = await getAcademicSnapshot();
  const index = snapshot.subjects.findIndex((s) => s.id === id);
  const subject = snapshot.subjects[index];
  if (!subject) notFound();
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <Link
          href="/notes/matieres"
          className="mb-1 inline-flex min-h-11 items-center gap-1.5 rounded-full text-sm font-semibold text-brand-text outline-none hover:underline focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          <ArrowLeft className="size-4" aria-hidden /> Matières et notes
        </Link>
        <PageHeader title={subject.name} description="Tes notes dans cette matière" />
      </div>
      <SubjectCard subject={subject} tint={index} />
      <ConventionNote />
    </div>
  );
}
