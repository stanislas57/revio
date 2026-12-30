import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/page-header";
import { FirstVisit } from "@/modules/academic/components/first-visit";
import { NotesHub } from "@/modules/academic/components/notes-hub";
import { AddNotesMenu } from "@/modules/academic/components/add-notes-menu";
import { NotesBanner } from "@/modules/academic/components/notes-banner";
import { ConventionNote } from "@/modules/academic/components/convention-note";
import { MySubjects } from "@/modules/academic/components/my-subjects";
import { WhatIfCard } from "@/modules/academic/components/what-if-card";
import { progressSinceSeptember } from "@/modules/academic/domain/notes-play";
import { loadNotesOverview } from "@/modules/academic/server/overview";
import { PronoteAutoSync } from "@/modules/academic/components/pronote-status";
import { getPronoteStatus } from "@/modules/academic/server/pronote-queries";
import { getMyAdvice } from "@/modules/planning/server/queries";

export const metadata: Metadata = { title: "Mes notes" };
// The Pronote and École Directe syncs run from this page when they are stale (D-110, D-111).
export const maxDuration = 60;

export default async function NotesPage() {
  const [data, pronote, ecoledirecte, advice] = await Promise.all([
    loadNotesOverview(),
    getPronoteStatus().catch(() => ({ state: "unavailable" }) as const),
    getPronoteStatus("ecoledirecte").catch(() => ({ state: "unavailable" }) as const),
    // The status of each subject (D-129) is a help: without it, the tiles show without their chip.
    getMyAdvice().catch(() => null),
  ]);
  const statuses = advice ? new Map(advice.priorities.map((p) => [p.id, p.level] as const)) : undefined;
  const { snapshot, dashboard, toWork } = data;
  const subjects = dashboard.activeSubjects;
  // Variant B (D-90), one layout on every screen: the average and its goal, the subjects with the grade to aim for,
  // « Et si j'avais… », then the other tools. With no subject yet: the first visit, in three steps.
  // Passe de finition (D-133): the average and its goal, the subjects, one button to add grades, « Et si j'avais… »
  // left open, then the exams and the goal as lines. With no subject yet: the first visit, in three steps.
  return (
    <div className="space-y-6">
      <PageHeader title="Mes notes" />

      {subjects.length === 0 ? (
        <FirstVisit target={snapshot.targetAverage} pronote={pronote.state !== "unavailable"} />
      ) : (
        <>
          <NotesBanner dashboard={dashboard} progress={progressSinceSeptember(subjects, snapshot.today)} />
          <MySubjects subjects={subjects} target={snapshot.targetAverage} statuses={statuses} />
          <AddNotesMenu pronote={pronote.state} ecoledirecte={ecoledirecte.state} />
          <div className="grid items-start gap-6 lg:grid-cols-2">
            <WhatIfCard subjects={subjects} initialId={toWork} />
            <NotesHub data={data} />
          </div>
        </>
      )}

      {subjects.length === 0 && <AddNotesMenu pronote={pronote.state} ecoledirecte={ecoledirecte.state} />}
      {pronote.state === "connected" && <PronoteAutoSync lastSyncedAt={pronote.lastSyncedAt} />}
      {ecoledirecte.state === "connected" && (
        <PronoteAutoSync service="ecoledirecte" lastSyncedAt={ecoledirecte.lastSyncedAt} />
      )}
      <ConventionNote />
    </div>
  );
}
