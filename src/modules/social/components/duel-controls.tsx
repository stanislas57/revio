"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult, PublicUser } from "@/lib/contracts";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { cn } from "@/lib/utils";
import type { DuelQuestion } from "../contracts";
import { DUEL_QUESTIONS } from "../domain/duels";
import { userLabel } from "../domain/names";
import { answerDuel, createDuel, deleteDuel, reloadDuel } from "../server/duel-actions";

function useRedirecting() {
  const [pending, startTransition] = useTransition();
  const run = (fn: () => Promise<ActionResult<null>>) =>
    startTransition(async () => {
      // On success the server redirects: there is no result to read.
      const res = await fn();
      if (res && !res.ok) toast.error(res.error.message);
    });
  return { pending, run };
}

export function RematchButton({ opponentId, sheetId }: { opponentId: string; sheetId: string }) {
  const { pending, run } = useRedirecting();
  return (
    <Button
      type="button"
      disabled={pending}
      className="min-h-11 self-start bg-revio-deep px-5 text-white"
      onClick={() => run(() => createDuel(opponentId, sheetId))}
    >
      Prendre ma revanche
    </Button>
  );
}

export function DeleteDuelButton({ duelId, label }: { duelId: string; label: string }) {
  const { pending, run } = useRedirecting();
  return (
    <Button
      type="button"
      variant="outline"
      className="min-h-11 self-start"
      disabled={pending}
      onClick={() => {
        if (window.confirm("Supprimer ce duel pour vous deux ?")) run(() => deleteDuel(duelId));
      }}
    >
      {label}
    </Button>
  );
}

export function NewDuelForm({
  friends,
  sheets,
}: {
  friends: PublicUser[];
  /** Sheets large enough for a duel. */
  sheets: { id: string; label: string }[];
}) {
  const { pending, run } = useRedirecting();
  const [friend, setFriend] = useState("");
  const [sheet, setSheet] = useState("");
  return (
    <form
      aria-labelledby="new-duel-title"
      className="space-y-3 rounded-3xl border bg-card p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (friend && sheet) run(() => createDuel(friend, sheet));
      }}
    >
      <h2 id="new-duel-title" className="font-heading text-lg font-bold">
        Nouveau duel
      </h2>
      <div className="space-y-1">
        <Label htmlFor="duel-friend">Ton adversaire</Label>
        <NativeSelect
          id="duel-friend"
          value={friend}
          onChange={(e) => setFriend(e.target.value)}
          className="h-11 w-full"
        >
          <NativeSelectOption value="">Choisis un ami</NativeSelectOption>
          {friends.map((f) => (
            <NativeSelectOption key={f.id} value={f.id}>
              {userLabel(f)}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <div className="space-y-1">
        <Label htmlFor="duel-sheet">La fiche des questions</Label>
        <NativeSelect
          id="duel-sheet"
          value={sheet}
          onChange={(e) => setSheet(e.target.value)}
          className="h-11 w-full"
        >
          <NativeSelectOption value="">Choisis une fiche</NativeSelectOption>
          {sheets.map((s) => (
            <NativeSelectOption key={s.id} value={s.id}>
              {s.label}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </div>
      <p className="text-xs text-revio-text-readable">
        {sheets.length === 0
          ? "Il faut d'abord une fiche d'au moins 5 cartes (la tienne ou celle d'un ami)."
          : `${DUEL_QUESTIONS} questions chacun, quand vous voulez, pendant 48 h. Pour le jeu : pas d'XP.`}
      </p>
      <Button type="submit" className="min-h-11" disabled={pending || !friend || !sheet}>
        Lancer le duel
      </Button>
    </form>
  );
}

/** The caller's next question: pick an answer, see whether it was right, continue. */
export function DuelPlay({ duelId, question }: { duelId: string; question: DuelQuestion }) {
  const [picked, setPicked] = useState<{ choice: number; correct: boolean } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <section aria-label="Question du duel" className="space-y-3">
      <p className="text-sm text-revio-text-readable">
        Question {question.position} / {DUEL_QUESTIONS}
      </p>
      <p className="rounded-3xl bg-brand-soft px-6 py-8 text-center font-heading text-xl font-bold break-words whitespace-pre-wrap">
        {question.question}
      </p>
      <ul className="space-y-2">
        {question.choices.map((text, i) => (
          <li key={i}>
            <Button
              type="button"
              variant="outline"
              disabled={pending || picked !== null}
              className={cn(
                "h-auto min-h-11 w-full justify-start px-4 py-3 text-left break-words whitespace-pre-wrap disabled:opacity-100",
                picked?.choice === i && "border-2 border-primary bg-brand-soft",
              )}
              onClick={() =>
                startTransition(async () => {
                  const res = await answerDuel(duelId, question.position, i);
                  if (!res.ok) toast.error(res.error.message);
                  else setPicked({ choice: i, correct: res.data.correct });
                })
              }
            >
              {text}
            </Button>
          </li>
        ))}
      </ul>
      {picked && (
        <>
          <p role="status" className="text-sm font-bold">
            {picked.correct ? "Bonne réponse !" : "Raté."}
          </p>
          <Button className="min-h-11 w-full" disabled={pending} onClick={() => startTransition(reloadDuel)}>
            {question.position === DUEL_QUESTIONS ? "Voir le résultat" : "Question suivante"}
          </Button>
        </>
      )}
    </section>
  );
}
