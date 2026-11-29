"use client";

import { useState, useTransition, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import type { FreeSlot } from "../domain/timetable";
import { addEvent } from "../server/actions";

/** One free slot becomes a revision of the agenda (kind « study », no subject, once). */
async function planSlot(slot: FreeSlot) {
  return addEvent({
    title: "Révision",
    kind: "study",
    subjectId: null,
    startsOn: slot.date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    recurrence: "none",
    repeatUntil: "",
  });
}

/**
 * Plans the given free slots in the agenda, one after the other. Used by « Tout planifier » (the summary card),
 * the dashed card of the grid and « Ajouter » of the day view: the person always asks for it, nothing is planned
 * by itself.
 */
export function PlanSlots({
  slots,
  label,
  className,
  children,
}: {
  slots: FreeSlot[];
  /** The accessible name when it must differ from the text (it has to start with the visible text). */
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  const [pending, start] = useTransition();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <>
      <button
        type="button"
        aria-label={label}
        disabled={pending}
        className={cn("disabled:opacity-60", className)}
        onClick={() =>
          start(async () => {
            setMessage(null);
            for (const slot of slots) {
              const res = await planSlot(slot);
              if (!res.ok) {
                setMessage(res.error.message);
                return;
              }
            }
          })
        }
      >
        {children}
      </button>
      {message && (
        <span role="alert" className="text-xs text-destructive">
          {message}
        </span>
      )}
    </>
  );
}
