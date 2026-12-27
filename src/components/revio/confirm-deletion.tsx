"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { UNDO_SECONDS } from "./undoable";

/**
 * Asks before deleting (D-91), and says exactly what goes and what stays. After « Supprimer », the caller hides the
 * item and `deleteWithUndo` leaves 6 seconds to change one's mind.
 */
export function ConfirmDeletion({
  open,
  onOpenChange,
  title,
  erased,
  kept,
  note,
  onConfirm,
  confirmLabel = "Supprimer",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  erased: readonly string[];
  kept: readonly string[];
  /** A gentler option, when there is one (archive instead…). */
  note?: string;
  onConfirm: () => void;
  confirmLabel?: string;
}) {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="[border-radius:28px_22px_30px_24px]">
        <AlertDialogHeader>
          <AlertDialogTitle className="font-heading">{title}</AlertDialogTitle>
          <AlertDialogDescription>Tu auras {UNDO_SECONDS} secondes pour annuler.</AlertDialogDescription>
        </AlertDialogHeader>
        <div className="grid gap-3 text-sm sm:grid-cols-2">
          <section
            aria-label="Ce qui sera effacé"
            className="rounded-2xl border-l-4 border-destructive bg-destructive/5 p-3"
          >
            <h3 className="mb-1 font-bold">Ce qui sera effacé</h3>
            <ul className="list-disc space-y-0.5 pl-4">
              {erased.map((e) => (
                <li key={e}>{e}</li>
              ))}
            </ul>
          </section>
          <section aria-label="Ce qui reste" className="rounded-2xl bg-brand-soft p-3">
            <h3 className="mb-1 font-bold">Ce qui reste</h3>
            <ul className="list-disc space-y-0.5 pl-4">
              {kept.map((k) => (
                <li key={k}>{k}</li>
              ))}
            </ul>
          </section>
        </div>
        {note && <p className="text-sm text-muted-foreground">{note}</p>}
        <AlertDialogFooter>
          <AlertDialogCancel className="min-h-11">Garder</AlertDialogCancel>
          <AlertDialogAction variant="destructive" className="min-h-11" onClick={onConfirm}>
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
