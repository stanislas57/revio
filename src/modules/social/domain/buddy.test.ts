import { describe, expect, it } from "vitest";
import {
  CHEERS,
  buddyInviteMessage,
  cheerSchema,
  formatMeeting,
  isMeetingCurrent,
  meetingSchema,
} from "./buddy";

const now = new Date("2026-11-29T10:00:00Z");

describe("formatMeeting", () => {
  it("says today, tomorrow or the date, in the given time zone", () => {
    expect(formatMeeting("2026-11-29T16:30:00Z", "Europe/Paris", now)).toBe("aujourd'hui à 17:30");
    expect(formatMeeting("2026-11-30T08:00:00Z", "Europe/Paris", now)).toBe("demain à 09:00");
    expect(formatMeeting("2026-12-03T16:30:00Z", "Europe/Paris", now)).toBe("le 3 décembre à 17:30");
  });

  it("follows the time zone across midnight", () => {
    expect(formatMeeting("2026-11-29T23:30:00Z", "Europe/Paris", now)).toBe("demain à 00:30");
  });
});

describe("meetings", () => {
  it("stays for one hour after its time", () => {
    expect(isMeetingCurrent("2026-11-29T09:30:00Z", now)).toBe(true);
    expect(isMeetingCurrent("2026-11-29T08:30:00Z", now)).toBe(false);
  });

  it("refuses a link and a long label", () => {
    const at = "2026-11-29T16:30:00.000Z";
    expect(meetingSchema.safeParse({ at, label: "Chimie" }).success).toBe(true);
    expect(meetingSchema.safeParse({ at, label: "meet.gg/x" }).success).toBe(false);
    expect(meetingSchema.safeParse({ at, label: "a".repeat(41) }).success).toBe(false);
    expect(meetingSchema.safeParse({ at: "demain", label: "" }).success).toBe(false);
  });
});

describe("cheerSchema", () => {
  it("accepts the four cheers only", () => {
    for (const c of CHEERS) expect(cheerSchema.safeParse(c).success).toBe(true);
    expect(cheerSchema.safeParse("💩").success).toBe(false);
    expect(cheerSchema.safeParse("bravo").success).toBe(false);
  });
});

describe("buddyInviteMessage", () => {
  it("names who invites", () => {
    expect(buddyInviteMessage("@tom")).toEqual({
      title: "Invitation en binôme",
      body: "@tom t'invite à être son binôme sur Revio. Touche pour répondre.",
    });
  });
  it("never shows an empty name", () => {
    expect(buddyInviteMessage("  ").body.startsWith("Un ami t'invite")).toBe(true);
  });
});
