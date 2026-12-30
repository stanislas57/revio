import { describe, expect, it } from "vitest";
import { pushSubscriptionSchema, reminderMessage, reminderSchema, REMINDER_HOURS } from "./reminders";

describe("reminders", () => {
  it("talks about the streak only when there is one to keep", () => {
    expect(reminderMessage(true).title).toBe("Garde ta série 🔥");
    expect(reminderMessage(false).title).toBe("Ton arbre t'attend 🌱");
    expect(reminderMessage(false).body).not.toMatch(/note|moyenne/i);
  });

  it("accepts an hour of the day only", () => {
    expect(reminderSchema.safeParse({ enabled: true, hour: 18 }).success).toBe(true);
    expect(reminderSchema.safeParse({ enabled: true, hour: 24 }).success).toBe(false);
    expect(reminderSchema.safeParse({ enabled: true, hour: 18.5 }).success).toBe(false);
    expect(REMINDER_HOURS.every((h) => reminderSchema.safeParse({ enabled: true, hour: h }).success)).toBe(
      true,
    );
  });

  it("keeps only https push addresses with both keys", () => {
    const keys = { p256dh: "pk", auth: "au" };
    expect(pushSubscriptionSchema.safeParse({ endpoint: "https://push.example/1", keys }).success).toBe(true);
    expect(pushSubscriptionSchema.safeParse({ endpoint: "http://push.example/1", keys }).success).toBe(false);
    expect(
      pushSubscriptionSchema.safeParse({ endpoint: "https://push.example/1", keys: { p256dh: "pk" } })
        .success,
    ).toBe(false);
  });
});
