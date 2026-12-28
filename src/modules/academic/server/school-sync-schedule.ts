import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { syncLink, type SchoolLink } from "./school-sync-core";

/** How long a link may wait between two automatic reads (the task runs every hour). */
export const SCHEDULED_STALE_MINUTES = 55;
/** Links taken by one run, read 4 at a time, within the route's 60 s. */
export const SCHEDULED_BATCH = 24;
const PARALLEL = 4;
const BUDGET_MS = 45_000;

const linkSchema = z.object({
  user_id: z.uuid(),
  provider: z.enum(["pronote", "ecoledirecte"]),
  instance_url: z.string(),
  username: z.string(),
  account_kind: z.coerce.number(),
  device_uuid: z.string(),
  token_ciphertext: z.string(),
  import_id: z.string().nullable(),
});

export type ScheduledRun = { taken: number; synced: number; failed: number; postponed: number };

/**
 * One run of the scheduled sync (D-112): takes the links due (SQL `claim_school_syncs`, server key only), reads them
 * a few at a time, and gives back the ones it had no time for. `now` is for tests.
 */
export async function runScheduledSchoolSync(
  db: SupabaseClient,
  sync: (db: SupabaseClient, link: SchoolLink) => Promise<{ ok: boolean }> = syncLink,
  now: () => number = Date.now,
): Promise<ScheduledRun> {
  const start = now();
  const claimed = await db.rpc("claim_school_syncs", {
    max_links: SCHEDULED_BATCH,
    stale_minutes: SCHEDULED_STALE_MINUTES,
  });
  if (claimed.error) throw new Error("claim failed");
  const links = z.array(linkSchema).parse(claimed.data ?? []);
  const run: ScheduledRun = { taken: links.length, synced: 0, failed: 0, postponed: 0 };
  const queue = [...links];
  const postponed: SchoolLink[] = [];
  await Promise.all(
    Array.from({ length: PARALLEL }, async () => {
      for (let link = queue.shift(); link; link = queue.shift()) {
        if (now() - start > BUDGET_MS) {
          postponed.push(link);
          continue;
        }
        const outcome = await sync(db, link);
        if (outcome.ok) run.synced++;
        else run.failed++;
      }
    }),
  );
  for (const link of postponed) {
    await db
      .from("school_connections")
      .update({ sync_claimed_at: null })
      .eq("user_id", link.user_id)
      .eq("provider", link.provider);
  }
  run.postponed = postponed.length;
  return run;
}
