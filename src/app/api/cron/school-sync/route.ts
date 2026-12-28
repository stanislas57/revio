import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSecretClient } from "@/lib/supabase/admin";
import { runScheduledSchoolSync } from "@/modules/academic/server/school-sync-schedule";
import { canStoreSchoolTokens } from "@/modules/academic/server/token-box";

// Scheduled sync of Pronote / École Directe grades, app closed (D-112). Called every hour by a Supabase scheduled
// task (docs/SYNC.md) with « Authorization: Bearer <CRON_SECRET> ». Nobody else can trigger it.
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const digest = (s: string) => createHash("sha256").update(s).digest();

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET ?? "";
  if (secret.length < 32) return false;
  const given = (request.headers.get("authorization") ?? "").replace(/^Bearer\s+/i, "");
  return timingSafeEqual(digest(given), digest(secret));
}

export async function POST(request: Request) {
  if (!authorized(request)) return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  const db = createSecretClient();
  if (!db || !canStoreSchoolTokens()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  // Only counts come back: no name, no grade, no error text.
  return NextResponse.json(await runScheduledSchoolSync(db));
}
