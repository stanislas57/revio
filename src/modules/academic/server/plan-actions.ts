"use server";

import { refresh } from "next/cache";
import { fail, succeed, toActionError } from "@/lib/action-errors";
import { requireUser } from "@/lib/auth";
import type { ActionResult } from "@/lib/contracts";
import { planBlocksSchema, type PlanBlocksInput } from "../schemas";
import { validate } from "./validate";

/**
 * Puts the revision blocks of « Répartir mon temps » in the agenda (kind « study », once, no plan status: the person
 * asked for them). A block already there (same subject, day and hours) is skipped, so pressing twice adds nothing.
 * Whether the blocks fit the free time was decided when they were proposed; the agenda signals overlaps anyway.
 */
export async function placeStudyBlocks(
  input: PlanBlocksInput,
): Promise<ActionResult<{ placed: number; skipped: number }>> {
  const v = validate(planBlocksSchema, input);
  if (!v.ok) return v.result;
  const { supabase } = await requireUser();

  const subjectIds = [...new Set(v.data.map((b) => b.subjectId))];
  const subjects = await supabase.from("subjects").select("id, name").in("id", subjectIds);
  if (subjects.error) return fail(toActionError(subjects.error));
  const names = new Map((subjects.data ?? []).map((s) => [String(s.id), String(s.name)]));
  if (names.size !== subjectIds.length) {
    return fail({ code: "not_found", message: "Une des matières n'existe plus." });
  }

  const dates = v.data.map((b) => b.date).sort();
  const existing = await supabase
    .from("calendar_events")
    .select("subject_id, starts_on, start_time, end_time")
    .eq("kind", "study")
    .eq("recurrence", "none")
    .gte("starts_on", dates[0]!)
    .lte("starts_on", dates[dates.length - 1]!);
  if (existing.error) return fail(toActionError(existing.error));
  const trim = (t: unknown) => String(t ?? "").slice(0, 5);
  const taken = new Set(
    (existing.data ?? []).map(
      (e) => `${e.subject_id}|${e.starts_on}|${trim(e.start_time)}|${trim(e.end_time)}`,
    ),
  );
  const fresh = v.data.filter((b) => !taken.has(`${b.subjectId}|${b.date}|${b.startTime}|${b.endTime}`));
  if (fresh.length > 0) {
    const { error } = await supabase.from("calendar_events").insert(
      fresh.map((b) => ({
        subject_id: b.subjectId,
        title: `Révision ${names.get(b.subjectId)}`.slice(0, 120),
        kind: "study",
        starts_on: b.date,
        last_on: b.date,
        start_time: b.startTime,
        end_time: b.endTime,
        recurrence: "none",
      })),
    );
    if (error) return fail(toActionError(error));
    refresh();
  }
  return succeed({ placed: fresh.length, skipped: v.data.length - fresh.length });
}
