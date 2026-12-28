import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import type { SupabaseClient } from "@supabase/supabase-js";
import { runScheduledSchoolSync } from "./school-sync-schedule";

const link = (n: number) => ({
  user_id: `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`,
  provider: n % 2 ? "pronote" : "ecoledirecte",
  instance_url: "https://x.index-education.net/pronote/",
  username: "u",
  account_kind: 6,
  device_uuid: "d",
  token_ciphertext: "v1.x",
  import_id: null,
});

function fakeDb(rows: unknown[]) {
  const released: string[] = [];
  const db = {
    rpc: vi.fn(async () => ({ data: rows, error: null })),
    from: () => ({
      update: () => ({
        eq: (_c: string, user: string) => ({
          eq: async () => {
            released.push(user);
            return { error: null };
          },
        }),
      }),
    }),
  };
  return { db: db as unknown as SupabaseClient, released };
}

describe("runScheduledSchoolSync", () => {
  it("reads every link taken and counts the outcomes", async () => {
    const { db, released } = fakeDb([link(1), link(2), link(3)]);
    const sync = vi.fn(async (_db: SupabaseClient, l: { user_id: string }) => ({
      ok: !l.user_id.endsWith("2"),
    }));
    const run = await runScheduledSchoolSync(db, sync);
    expect(run).toEqual({ taken: 3, synced: 2, failed: 1, postponed: 0 });
    expect(sync).toHaveBeenCalledTimes(3);
    expect(released).toEqual([]);
  });

  it("gives back the links it has no time for, for the next run", async () => {
    const { db, released } = fakeDb([link(1), link(2), link(3), link(4), link(5), link(6)]);
    let t = 0;
    const sync = vi.fn(async () => {
      t += 50_000; // each read « takes » 50 s: only the first 4 (in parallel) start
      return { ok: true };
    });
    const run = await runScheduledSchoolSync(db, sync, () => t);
    expect(run.taken).toBe(6);
    expect(run.synced + run.postponed).toBe(6);
    expect(run.postponed).toBeGreaterThan(0);
    expect(released).toHaveLength(run.postponed);
  });

  it("refuses an unexpected answer from the database", async () => {
    const { db } = fakeDb([{ user_id: "not-a-uuid" }]);
    await expect(runScheduledSchoolSync(db, vi.fn())).rejects.toThrow();
  });
});
