"use client";

import { startSession } from "@/modules/focus/server/actions";
import type { EveningBlock } from "../domain/tonight";
import { saveEvening } from "./evening-store";

/** Starts the session of one study block of an evening and remembers where the evening is. */
export async function launchBlock(
  blocks: EveningBlock[],
  index: number,
  share: boolean,
  startedAt: number,
): Promise<string | null> {
  const block = blocks[index];
  if (!block || block.kind !== "study") return "Étape introuvable.";
  const res = await startSession({
    mode: "countdown",
    plannedMinutes: block.minutes,
    subjectId: block.subjectId ?? undefined,
    visibility: share ? "friends" : "private",
  });
  if (!res.ok) return res.error.message;
  saveEvening({ blocks, step: index, sessionId: res.data.id, startedAt });
  return null;
}
