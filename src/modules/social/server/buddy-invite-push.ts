import "server-only";
import webpush from "web-push";
import { z } from "zod";
import { createSecretClient } from "@/lib/supabase/admin";
import { vapidConfigured } from "@/modules/profile/server/reminder-send";
import { buddyInviteMessage } from "../domain/buddy";

const rowsSchema = z.array(
  z.object({ endpoint: z.string(), p256dh: z.string(), auth: z.string(), requester_name: z.string() }),
);

/**
 * « X t'invite à être son binôme » on the invited friend's phone (D-146). Sent only to the browsers where the friend
 * turned notifications on; the SQL function hands them out once per proposal and once a day per pair. Off (nothing
 * sent, no error) while the secret key or the VAPID keys are not set. Never throws: the proposal is already saved.
 */
export async function sendBuddyInvitePush(buddyId: string): Promise<number> {
  const db = createSecretClient();
  if (!db || !vapidConfigured()) return 0;
  try {
    const { data, error } = await db.rpc("claim_buddy_invite_push", { p_buddy: buddyId });
    if (error) return 0;
    const rows = rowsSchema.parse(data ?? []);
    if (rows.length === 0) return 0;
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "https://revio-six.vercel.app",
      process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? "",
      process.env.VAPID_PRIVATE_KEY ?? "",
    );
    const payload = JSON.stringify({
      ...buddyInviteMessage(rows[0]!.requester_name),
      url: "/social?binome=1",
      tag: "revio-buddy-invite",
    });
    const sent = await Promise.allSettled(
      rows.map((r) =>
        webpush.sendNotification(
          { endpoint: r.endpoint, keys: { p256dh: r.p256dh, auth: r.auth } },
          payload,
          {
            TTL: 24 * 60 * 60,
            urgency: "high",
          },
        ),
      ),
    );
    return sent.filter((s) => s.status === "fulfilled").length;
  } catch {
    return 0;
  }
}
