import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { getMyProfile } from "@/modules/profile/server/queries";
import { DuelCard } from "@/modules/social/components/duel-card";
import { DuelPlay, RematchButton } from "@/modules/social/components/duel-controls";
import { duelPhase } from "@/modules/social/domain/duels";
import { userLabel } from "@/modules/social/domain/names";
import { getDuelQuestion, listDuels } from "@/modules/social/server/duels";

export const metadata: Metadata = { title: "Duel express" };

export default async function DuelPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const [duels, profile] = await Promise.all([listDuels(), getMyProfile()]);
  const duel = duels.find((d) => d.id === id);
  if (!duel) notFound();
  const phase = duelPhase(duel);
  const question = phase === "to_play" ? await getDuelQuestion(duel.id) : null;
  return (
    <>
      <Link
        href="/social/duels"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Tous les duels
      </Link>
      <PageHeader title="Duel express" description={`${duel.title} · contre ${userLabel(duel.other)}`} />
      <div className="mx-auto max-w-xl space-y-4">
        {question ? (
          // A new key per question: the previous choice must not stay selected.
          <DuelPlay key={question.position} duelId={duel.id} question={question} />
        ) : (
          <DuelCard duel={duel} me={profile}>
            {phase === "finished" && <RematchButton opponentId={duel.other.id} sheetId={duel.sheetId} />}
            {phase === "to_play" && (
              <p className="text-sm">Ce duel ne peut plus être joué : la fiche n&apos;est plus disponible.</p>
            )}
          </DuelCard>
        )}
      </div>
    </>
  );
}
