import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { getMyProfile } from "@/modules/profile/server/queries";
import { DuelCard } from "@/modules/social/components/duel-card";
import { DeleteDuelButton, NewDuelForm, RematchButton } from "@/modules/social/components/duel-controls";
import { duelPhase } from "@/modules/social/domain/duels";
import { userLabel } from "@/modules/social/domain/names";
import { listDuels } from "@/modules/social/server/duels";
import { listFriends } from "@/modules/social/server/queries";
import { listSheets } from "@/modules/social/server/sheets";

export const metadata: Metadata = { title: "Duels" };

export default async function DuelsPage() {
  const [duels, friends, sheets, profile] = await Promise.all([
    listDuels(),
    listFriends(),
    listSheets(),
    getMyProfile(),
  ]);
  return (
    <>
      <Link
        href="/social"
        className="mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <ArrowLeft className="size-4" aria-hidden /> Retour au social
      </Link>
      <PageHeader title="Duels" description="5 questions tirées d'une fiche, contre un ami." />
      <div className="mx-auto max-w-xl space-y-4">
        {duels.map((d) => {
          const phase = duelPhase(d);
          return (
            <DuelCard key={d.id} duel={d} me={profile}>
              <div className="flex flex-wrap gap-2">
                {phase === "to_play" && (
                  <Button asChild className="min-h-11 bg-revio-deep px-5 text-white">
                    <Link href={`/social/duels/${d.id}`}>Jouer</Link>
                  </Button>
                )}
                {phase === "finished" && <RematchButton opponentId={d.other.id} sheetId={d.sheetId} />}
                <DeleteDuelButton
                  duelId={d.id}
                  label={phase === "to_play" && !d.iChallenged ? "Refuser" : "Supprimer"}
                />
              </div>
            </DuelCard>
          );
        })}
        <NewDuelForm
          friends={friends.map((f) => f.user)}
          sheets={sheets
            .filter((s) => s.cardCount >= 5 && !s.hidden)
            .map((s) => ({ id: s.id, label: `${s.title} (${s.isMine ? "toi" : userLabel(s.author)})` }))}
        />
      </div>
    </>
  );
}
