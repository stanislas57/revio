import "server-only";
import { z } from "zod";
import { requireUser } from "@/lib/auth";
import { DEFAULT_REMINDER, type DailyReminder } from "../domain/reminders";

const rowSchema = z.object({ enabled: z.boolean(), hour: z.number() });

/** The VAPID public key: public by design (it identifies Revio to the browser's push service). Null when not set. */
export function vapidPublicKey(): string | null {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "";
  return key.length > 20 ? key : null;
}

/** The caller's daily reminder (owner only, RLS). Off when never set or when it cannot be read. */
export async function getMyReminder(): Promise<DailyReminder> {
  const { supabase, user } = await requireUser();
  const { data } = await supabase
    .from("daily_reminders")
    .select("enabled, hour")
    .eq("user_id", user.id)
    .maybeSingle();
  const parsed = rowSchema.safeParse(data);
  return parsed.success ? parsed.data : { ...DEFAULT_REMINDER };
}
