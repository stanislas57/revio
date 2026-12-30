import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { z } from "zod";
import { reminderMessage } from "../domain/reminders";

const dueSchema = z.array(
  z.object({
    user_id: z.string(),
    endpoint: z.string(),
    p256dh: z.string(),
    auth: z.string(),
    revised_yesterday: z.boolean(),
  }),
);

/** VAPID keys (D-131): the private one is a server secret (Vercel), never in the repo or in a NEXT_PUBLIC_ variable. */
export function vapidConfigured(): boolean {
  return (
    (process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "").length > 20 &&
    (process.env.VAPID_PRIVATE_KEY ?? "").length > 20
  );
}

/**
 * Sends the reminders due this hour. The SQL function takes them (enabled, chosen hour, not sent today, no session
 * today) and marks them sent, so a run repeated in the same hour sends nothing. A browser that unsubscribed (404/410)
 * is forgotten. Only counts come back: no name, no address.
 */
export async function runDailyReminders(db: SupabaseClient, now = new Date()) {
  webpush.setVapidDetails(
    process.env.VAPID_SUBJECT || "https://revio-six.vercel.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
    process.env.VAPID_PRIVATE_KEY ?? "",
  );
  const { data, error } = await db.rpc("claim_daily_reminders", { p_now: now.toISOString() });
  if (error) return { due: 0, sent: 0, failed: 0, removed: 0, error: true };
  const due = dueSchema.parse(data ?? []);
  let sent = 0;
  let failed = 0;
  let removed = 0;
  await Promise.all(
    due.map(async (row) => {
      const message = reminderMessage(row.revised_yesterday);
      try {
        await webpush.sendNotification(
          { endpoint: row.endpoint, keys: { p256dh: row.p256dh, auth: row.auth } },
          JSON.stringify({ ...message, url: "/accueil" }),
          { TTL: 60 * 60, urgency: "normal" },
        );
        sent++;
      } catch (e) {
        const status = (e as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) {
          await db
            .from("push_subscriptions")
            .delete()
            .eq("user_id", row.user_id)
            .eq("endpoint", row.endpoint);
          removed++;
        } else failed++;
      }
    }),
  );
  return { due: due.length, sent, failed, removed };
}
