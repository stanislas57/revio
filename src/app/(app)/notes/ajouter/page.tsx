import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { AddSubjectForm } from "@/modules/academic/components/add-subject-form";
import { BackToNotes } from "@/modules/academic/components/back-to-notes";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Ajouter une matière" };

export default async function AddSubjectPage() {
  await requireUser();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <div>
        <BackToNotes />
        <PageHeader title="Ajouter une matière" />
      </div>
      <AddSubjectForm />
    </div>
  );
}
