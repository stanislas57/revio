import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSecretClient } from "@/lib/supabase/admin";
import { runDailyReminders, vapidConfigured } from "@/modules/profile/server/reminder-send";

// Daily reminders (D-131). Called every hour by a Supabase scheduled task (docs/REMINDERS.md) with
// « Authorization: Bearer <CRON_SECRET> ». Nobody else can trigger it.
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
  if (!db || !vapidConfigured()) return NextResponse.json({ error: "not configured" }, { status: 503 });
  return NextResponse.json(await runDailyReminders(db));
}
