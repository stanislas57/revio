import "server-only";
import { requireUser } from "@/lib/auth";
import type { Duel, DuelQuestion } from "../contracts";
import { PROFILE_COLUMNS, duelQuestionRowSchema, duelRowSchema, profileRowSchema } from "../schemas";
import { toPublicUser } from "./mappers";

const FAILED = "Impossible de charger les duels.";

/** The caller's last 20 duels (`my_duels()` hides the other score until the caller has finished). */
export async function listDuels(): Promise<Duel[]> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("my_duels");
  if (error) throw new Error(FAILED);
  const rows = duelRowSchema.array().parse(data ?? []);
  if (rows.length === 0) return [];
  const people = await supabase
    .from("profiles")
    .select(PROFILE_COLUMNS)
    .in("id", [...new Set(rows.map((r) => r.other_id))]);
  if (people.error) throw new Error(FAILED);
  const profiles = new Map(
    profileRowSchema
      .array()
      .parse(people.data ?? [])
      .map((p) => [p.id, toPublicUser(p)]),
  );
  return rows.flatMap((r) => {
    const other = profiles.get(r.other_id);
    return other
      ? [
          {
            id: r.id,
            sheetId: r.sheet_id,
            title: r.subject_label ?? r.sheet_title ?? "Fiche indisponible",
            other,
            iChallenged: r.i_challenged,
            myAnswered: r.my_answered,
            myScore: r.my_score,
            otherAnswered: r.other_answered,
            otherScore: r.other_score,
            createdAt: r.created_at,
            expiresAt: r.expires_at,
            finishedAt: r.finished_at,
          },
        ]
      : [];
  });
}

/** The caller's next question, or null when there is nothing left to answer or the duel cannot be played. */
export async function getDuelQuestion(duelId: string): Promise<DuelQuestion | null> {
  const { supabase } = await requireUser();
  const { data, error } = await supabase.rpc("duel_question", { p_duel: duelId });
  if (error) return null;
  return duelQuestionRowSchema.array().parse(data ?? [])[0] ?? null;
}
