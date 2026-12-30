import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { SessionSummary } from "@/modules/focus/components/session-summary";
import { getSessionResult } from "@/modules/focus/server/queries";
import { PlantedTree } from "@/modules/forest/components/planted-tree";
import { getMyForest } from "@/modules/forest/server/queries";
import { EveningNext } from "@/modules/planning/components/evening-next";
import { NextUp } from "@/modules/planning/components/next-up";
import { getMyAdvice } from "@/modules/planning/server/queries";
import { getMySettings } from "@/modules/profile/server/queries";
import { PhotoComposer } from "@/modules/social/components/photo-composer";
import { PhotoUnavailable } from "@/modules/social/components/photo-unavailable";
import { getPhotoState } from "@/modules/social/server/queries";

export const metadata: Metadata = { title: "Séance terminée" };

export default async function SessionSummaryPage({ params }: PageProps<"/focus/seance/[id]">) {
  const { id } = await params;
  const result = await getSessionResult(id);
  if (result === null) notFound();
  if (result === "running") redirect("/focus");
  // The tree is an extra: if the forest cannot be read, the summary still opens.
  // The photo is an extra too (D-109).
  const [forest, slot, settings, advice] = await Promise.all([
    getMyForest().catch(() => null),
    getPhotoState(id).catch(() => ({ state: "unavailable" }) as const),
    getMySettings().catch(() => null),
    // The next step is a help too (D-128).
    getMyAdvice().catch(() => null),
  ]);
  const share = settings?.shareSessionsByDefault ?? true;
  const planted = forest?.find((t) => t.sessionId === id) ?? null;
  return (
    <SessionSummary
      next={
        <EveningNext
          sessionId={id}
          share={share}
          fallback={
            advice && <NextUp priorities={advice.priorities} justDone={result.subjectName} share={share} />
          }
        />
      }
      planted={planted !== null}
      result={result}
      photo={
        slot.state === "ready" ? (
          <PhotoComposer postId={slot.postId} />
        ) : slot.state === "added" || result.belowMinimum ? null : (
          <PhotoUnavailable state={slot.state} />
        )
      }
      tree={forest && <PlantedTree tree={planted} />}
    />
  );
}
