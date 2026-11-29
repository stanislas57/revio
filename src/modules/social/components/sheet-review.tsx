"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import type { ReportReason, SheetDetail } from "../contracts";
import { REPORT_REASONS } from "../domain/comments";
import { reviewMessage, type ReviewOutcome } from "../domain/sheets";
import { completeSheetReview, deleteSheet, reportSheet, startSheetReview } from "../server/sheet-actions";

/** Goes through the cards one by one: question, answer, next. The database times it and grants the XP. */
export function SheetReview({ sheet }: { sheet: SheetDetail }) {
  const [index, setIndex] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [outcome, setOutcome] = useState<ReviewOutcome | null>(null);
  const [pending, startTransition] = useTransition();
  const card = index === null ? undefined : sheet.cards[index];
  const last = index === sheet.cards.length - 1;

  const start = () =>
    startTransition(async () => {
      const res = await startSheetReview(sheet.id);
      if (!res.ok) return void toast.error(res.error.message);
      setOutcome(null);
      setRevealed(false);
      setIndex(0);
    });

  const finish = () =>
    startTransition(async () => {
      const res = await completeSheetReview(sheet.id);
      if (!res.ok) return void toast.error(res.error.message);
      setOutcome(res.data.outcome);
      setIndex(null);
    });

  if (card && index !== null) {
    return (
      <section aria-label="Révision" className="space-y-3">
        <p className="text-sm text-revio-text-readable">
          Carte {index + 1} / {sheet.cards.length}
        </p>
        <div
          aria-live="polite"
          className="min-h-48 space-y-4 rounded-3xl bg-brand-soft px-6 py-8 text-center break-words"
        >
          <p className="font-heading text-xl font-bold whitespace-pre-wrap">{card.front}</p>
          {revealed && <p className="border-t pt-4 whitespace-pre-wrap">{card.back}</p>}
        </div>
        {!revealed ? (
          <Button className="min-h-11 w-full" onClick={() => setRevealed(true)}>
            Voir la réponse
          </Button>
        ) : last ? (
          <Button className="min-h-11 w-full" disabled={pending} onClick={finish}>
            Terminer la révision
          </Button>
        ) : (
          <Button
            className="min-h-11 w-full"
            onClick={() => {
              setRevealed(false);
              setIndex(index + 1);
            }}
          >
            Carte suivante
          </Button>
        )}
      </section>
    );
  }

  return (
    <div className="space-y-3">
      {outcome && (
        <p
          role="status"
          className="rounded-2xl bg-revio-lime px-4 py-3 text-sm font-bold text-revio-midnight"
        >
          {reviewMessage(outcome)}
        </p>
      )}
      <Button className="min-h-11 w-full" disabled={pending} onClick={start}>
        {sheet.reviewedByMe || outcome ? "Revoir la fiche" : "Commencer la révision"}
      </Button>
    </div>
  );
}

/** Delete for the author; report for a friend (the sheet then disappears for them). */
export function SheetOptions({ sheet }: { sheet: SheetDetail }) {
  const [pending, startTransition] = useTransition();
  const [reason, setReason] = useState<ReportReason>("other");
  const run = (fn: () => ReturnType<typeof deleteSheet>) =>
    startTransition(async () => {
      // On success the server redirects to the list.
      const res = await fn();
      if (res && !res.ok) toast.error(res.error.message);
    });

  if (sheet.isMine) {
    return (
      <Button
        variant="outline"
        className="min-h-11 text-destructive"
        disabled={pending}
        onClick={() => {
          if (window.confirm("Supprimer cette fiche, sa publication et ses commentaires ?"))
            run(() => deleteSheet(sheet.id));
        }}
      >
        Supprimer la fiche
      </Button>
    );
  }
  return (
    <details className="rounded-2xl border bg-card px-4">
      <summary className="flex min-h-11 cursor-pointer items-center text-sm font-bold">
        Signaler la fiche
      </summary>
      <div className="flex flex-wrap items-end gap-2 pb-3">
        <label className="space-y-1 text-sm">
          <span className="block">Motif</span>
          <select
            value={reason}
            onChange={(e) => setReason(e.target.value as ReportReason)}
            className="h-11 rounded-xl border bg-card px-3"
          >
            {REPORT_REASONS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <Button
          variant="outline"
          className="min-h-11"
          disabled={pending}
          onClick={() => run(() => reportSheet(sheet.id, reason))}
        >
          Envoyer le signalement
        </Button>
      </div>
    </details>
  );
}
