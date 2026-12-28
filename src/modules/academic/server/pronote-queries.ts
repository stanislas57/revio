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
      /** The hourly scheduled sync is set up on this server (D-112). */
      scheduled: boolean;
    };

/** The person's Pronote (or École Directe, D-111) link, never its token (D-110). « unavailable »: the server has no key to keep a token. */
export async function getPronoteStatus(
  provider: "pronote" | "ecoledirecte" = "pronote",
): Promise<PronoteStatus> {
  const { supabase } = await requireUser();
  const row = await supabase
    .from("school_connections")
    .select("establishment, last_synced_at, last_error")
    .eq("provider", provider)
    .limit(1);
  // A read failure (migration not applied yet) is « not connected »: the screen still opens.
  const conn = row.error ? undefined : row.data[0];
  if (!conn) return canStoreSchoolTokens() ? { state: "disconnected" } : { state: "unavailable" };
  const grades = await supabase.from("grades").select("id").like("external_id", `${provider}:%`);
  return {
    state: "connected",
    establishment: conn.establishment ? String(conn.establishment) : null,
    lastSyncedAt: conn.last_synced_at ? String(conn.last_synced_at) : null,
    lastError: conn.last_error ? String(conn.last_error) : null,
    grades: grades.data?.length ?? 0,
    scheduled: Boolean(process.env.SUPABASE_SECRET_KEY && (process.env.CRON_SECRET ?? "").length >= 32),
  };
}
