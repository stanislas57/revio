import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SessionSummary } from "@/modules/focus/components/session-summary";
import { getSessionResult } from "@/modules/focus/server/queries";
import { PlantedTree } from "@/modules/forest/components/planted-tree";
import { getMyForest } from "@/modules/forest/server/queries";

export const metadata: Metadata = { title: "Séance terminée" };

export default async function SessionSummaryPage({ params }: PageProps<"/focus/seance/[id]">) {
  const { id } = await params;
  const result = await getSessionResult(id);
  if (result === null) notFound();
  if (result === "running") redirect("/focus");
  // The tree is an extra: if the forest cannot be read, the summary still opens.
  const forest = await getMyForest().catch(() => null);
  return (
    <SessionSummary
      result={result}
      tree={forest && <PlantedTree tree={forest.find((t) => t.sessionId === id) ?? null} />}
    />
  );
}
