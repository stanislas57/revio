import "server-only";
import { requireUser } from "@/lib/auth";
import { canStoreSchoolTokens } from "./token-box";

export type PronoteStatus =
  | { state: "unavailable" }
  | { state: "disconnected" }
  | {
      state: "connected";
      establishment: string | null;
      lastSyncedAt: string | null;
      lastError: string | null;
      grades: number;
    };

/** The person's Pronote link, never its token (D-110). « unavailable »: the server has no key to keep a token. */
export async function getPronoteStatus(): Promise<PronoteStatus> {
  const { supabase } = await requireUser();
  const row = await supabase
    .from("school_connections")
    .select("establishment, last_synced_at, last_error")
    .limit(1);
  // A read failure (migration not applied yet) is « not connected »: the screen still opens.
  const conn = row.error ? undefined : row.data[0];
  if (!conn) return canStoreSchoolTokens() ? { state: "disconnected" } : { state: "unavailable" };
  const grades = await supabase.from("grades").select("id").like("external_id", "pronote:%");
  return {
    state: "connected",
    establishment: conn.establishment ? String(conn.establishment) : null,
    lastSyncedAt: conn.last_synced_at ? String(conn.last_synced_at) : null,
    lastError: conn.last_error ? String(conn.last_error) : null,
    grades: grades.data?.length ?? 0,
  };
}
