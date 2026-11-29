import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import type { SheetDetail, SheetSummary } from "../contracts";
import { PROFILE_COLUMNS, profileRowSchema, sheetRowSchema, uuidSchema } from "../schemas";
import { toPublicUser } from "./mappers";

type Client = Awaited<ReturnType<typeof requireUser>>["supabase"];

const FAILED = "Impossible de charger les fiches.";
const SHEET_COLUMNS = "id, owner_id, title, subject_label, card_count, hidden_at, created_at";

/** Adds to readable sheets their author, how many friends reviewed them and whether the caller did. */
async function describeSheets(
  supabase: Client,
  userId: string,
  rows: z.infer<typeof sheetRowSchema>[],
): Promise<SheetSummary[]> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [people, counts, mine] = await Promise.all([
    supabase
      .from("profiles")
      .select(PROFILE_COLUMNS)
      .in("id", [...new Set(rows.map((r) => r.owner_id))]),
    supabase.rpc("sheet_review_counts", { p_sheets: ids }),
    supabase.from("sheet_reviews").select("sheet_id, reviewed_at").eq("user_id", userId).in("sheet_id", ids),
  ]);
  if (people.error || counts.error || mine.error) throw new Error(FAILED);
  const profiles = new Map(
    profileRowSchema
      .array()
      .parse(people.data ?? [])
      .map((p) => [p.id, toPublicUser(p)]),
  );
  const reviews = new Map(
    z
      .array(z.object({ sheet_id: z.string(), reviews: z.number() }))
      .parse(counts.data ?? [])
      .map((c) => [c.sheet_id, c.reviews]),
  );
  const done = new Set(
    z
      .array(z.object({ sheet_id: z.string(), reviewed_at: z.string().nullable() }))
      .parse(mine.data ?? [])
      .filter((r) => r.reviewed_at !== null)
      .map((r) => r.sheet_id),
  );
  return rows.flatMap((r) => {
    const author = profiles.get(r.owner_id);
    return author
      ? [
          {
            id: r.id,
            author,
            isMine: r.owner_id === userId,
            title: r.title,
            subjectLabel: r.subject_label,
            cardCount: r.card_count,
            reviews: reviews.get(r.id) ?? 0,
            reviewedByMe: done.has(r.id),
            hidden: r.hidden_at !== null,
            createdAt: r.created_at,
          },
        ]
      : [];
  });
}

/** The sheets among `ids` that the caller can read (RLS), by id. */
export async function sheetsById(
  supabase: Client,
  userId: string,
  ids: string[],
): Promise<Map<string, SheetSummary>> {
  if (ids.length === 0) return new Map();
  const { data, error } = await supabase.from("study_sheets").select(SHEET_COLUMNS).in("id", ids);
  if (error) throw new Error(FAILED);
  const sheets = await describeSheets(supabase, userId, sheetRowSchema.array().parse(data ?? []));
  return new Map(sheets.map((s) => [s.id, s]));
}

/** The caller's sheets and their friends', newest first. */
export async function listSheets(): Promise<SheetSummary[]> {
  const { supabase, user } = await requireUser();
  const { data, error } = await supabase
    .from("study_sheets")
    .select(SHEET_COLUMNS)
    .order("created_at", { ascending: false })
    .limit(50);
  if (error) throw new Error(FAILED);
  return describeSheets(supabase, user.id, sheetRowSchema.array().parse(data ?? []));
}

/** One sheet with its cards, or null when it does not exist or is not readable (same answer). */
export async function getSheet(id: string): Promise<SheetDetail | null> {
  const { supabase, user } = await requireUser();
  if (!uuidSchema.safeParse(id).success) return null;
  const sheet = (await sheetsById(supabase, user.id, [id])).get(id);
  if (!sheet) return null;
  const { data, error } = await supabase
    .from("sheet_cards")
    .select("position, front, back")
    .eq("sheet_id", id)
    .order("position", { ascending: true });
  if (error) throw new Error(FAILED);
  return {
    ...sheet,
    cards: z.array(z.object({ position: z.number(), front: z.string(), back: z.string() })).parse(data ?? []),
  };
}
