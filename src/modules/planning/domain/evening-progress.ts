/**
 * Where an organised evening is (D-118). The plan is kept in the browser tab only (sessionStorage): it is a list of
 * blocks and the index of the block whose session is running. Nothing about it reaches the server.
 */
import type { EveningBlock } from "./tonight";

export type EveningProgress = {
  blocks: EveningBlock[];
  /** Index of the block whose session was started last. */
  step: number;
  /** That session, to show the next step only on its own summary. */
  sessionId: string;
  /** When the plan was started (ms), to forget a plan from another evening. */
  startedAt: number;
};

/** A plan is forgotten after 4 hours. */
export const EVENING_TTL_MS = 4 * 60 * 60 * 1000;

export type NextStep =
  | { kind: "pause"; minutes: number; what: string; then: { index: number; block: EveningBlock } }
  | { kind: "study"; index: number; block: EveningBlock }
  | { kind: "done" };

/** What follows the block of `progress.step`: a pause before a block, a block, or the end. */
export function nextStep(progress: EveningProgress): NextStep {
  const after = progress.blocks.slice(progress.step + 1);
  const firstStudy = after.findIndex((b) => b.kind === "study");
  if (firstStudy === -1) return { kind: "done" };
  const index = progress.step + 1 + firstStudy;
  const block = progress.blocks[index]!;
  const pause = after.slice(0, firstStudy).find((b) => b.kind === "pause");
  return pause
    ? { kind: "pause", minutes: pause.minutes, what: pause.what, then: { index, block } }
    : { kind: "study", index, block };
}

/** Whether a stored value is a plan still current for this session's summary. */
export function currentFor(raw: unknown, sessionId: string, now: number): EveningProgress | null {
  if (!raw || typeof raw !== "object") return null;
  const p = raw as Partial<EveningProgress>;
  if (!Array.isArray(p.blocks) || typeof p.step !== "number" || typeof p.startedAt !== "number") return null;
  if (p.sessionId !== sessionId || now - p.startedAt > EVENING_TTL_MS) return null;
  return p as EveningProgress;
}
