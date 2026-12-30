"use server";

import { fail, succeed } from "@/lib/action-errors";
import type { ActionResult } from "@/lib/contracts";
import { requireUser } from "@/lib/auth";
import {
  pushSubscriptionSchema,
  reminderSchema,
  type DailyReminder,
  type PushSubscriptionInput,
} from "../domain/reminders";

const SAVE_ERROR = "Impossible d'enregistrer ton rappel. Réessaie.";

/** Turns the daily reminder on or off and sets its hour (owner only: RLS). */
export async function saveReminder(input: DailyReminder): Promise<ActionResult<DailyReminder>> {
  const parsed = reminderSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? SAVE_ERROR });
  const { supabase, user } = await requireUser();
  const { data: existing } = await supabase
    .from("daily_reminders")
    .select("user_id")
    .eq("user_id", user.id)
    .maybeSingle();
  const { error } = existing
    ? await supabase
        .from("daily_reminders")
        .update({
          enabled: parsed.data.enabled,
          hour: parsed.data.hour,
          updated_at: new Date().toISOString(),
        })
        .eq("user_id", user.id)
    : await supabase.from("daily_reminders").insert({ enabled: parsed.data.enabled, hour: parsed.data.hour });
  if (error) return fail({ code: "internal", message: SAVE_ERROR });
  return succeed(parsed.data);
}

/** Remembers this browser, once its person allowed the notifications. Only its public push keys are stored. */
export async function savePushSubscription(input: PushSubscriptionInput): Promise<ActionResult<null>> {
  const parsed = pushSubscriptionSchema.safeParse(input);
  if (!parsed.success)
    return fail({ code: "validation", message: parsed.error.issues[0]?.message ?? SAVE_ERROR });
  const { supabase, user } = await requireUser();
  // Same browser again (or a new account on it): its old row goes first, so the address stays unique.
  await supabase
    .from("push_subscriptions")
    .delete()
    .eq("user_id", user.id)
    .eq("endpoint", parsed.data.endpoint);
  const { error } = await supabase.from("push_subscriptions").insert({
    endpoint: parsed.data.endpoint,
    p256dh: parsed.data.keys.p256dh,
    auth: parsed.data.keys.auth,
  });
  if (error) {
    return fail({
      code: error.code === "23505" ? "conflict" : "internal",
      message:
        error.code === "23505" ? "Ce navigateur reçoit déjà les rappels d'un autre compte." : SAVE_ERROR,
    });
  }
  return succeed(null);
}
