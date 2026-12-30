import { z } from "zod";

/** Daily reminder (D-131): a free web notification, at most one a day, at the hour the person chose. */
export const REMINDER_HOURS = [16, 17, 18, 19, 20, 21] as const;
export const DEFAULT_REMINDER_HOUR = 18;

export type DailyReminder = { enabled: boolean; hour: number };

export const DEFAULT_REMINDER: DailyReminder = { enabled: false, hour: DEFAULT_REMINDER_HOUR };

export const reminderSchema = z.object({
  enabled: z.boolean(),
  hour: z.number().int().min(0, "Heure invalide.").max(23, "Heure invalide."),
});

/** What the browser gives once the notifications are allowed (PushSubscription.toJSON()). */
export const pushSubscriptionSchema = z.object({
  endpoint: z
    .string()
    .max(1000)
    .refine((s) => s.startsWith("https://"), "Adresse de notification invalide."),
  keys: z.object({ p256dh: z.string().min(1).max(200), auth: z.string().min(1).max(100) }),
});

export type PushSubscriptionInput = z.infer<typeof pushSubscriptionSchema>;

export const hourLabel = (hour: number) => `${hour} h`;

/** The text of the reminder: short, kind, no guilt, and never a grade. */
export function reminderMessage(revisedYesterday: boolean): { title: string; body: string } {
  return revisedYesterday
    ? { title: "Garde ta série 🔥", body: "10 minutes suffisent pour valider ta journée." }
    : { title: "Ton arbre t'attend 🌱", body: "Une séance de 10 minutes, et ta journée est validée." };
}
