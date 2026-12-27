import { describe, expect, it } from "vitest";
import { notificationText, unreadCount } from "./notifications";

describe("notifications", () => {
  it("has a sentence for every kind, none mentioning grades or subjects", () => {
    for (const kind of [
      "friend_request",
      "friend_accepted",
      "post_reaction",
      "post_comment",
      "session_joined",
      "group_invite",
      "buddy_request",
      "buddy_accepted",
      "duel_request",
      "duel_finished",
      "group_challenge",
      "buddy_cheer",
    ] as const) {
      const text = notificationText({ kind });
      expect(text.length).toBeGreaterThan(10);
      expect(text).not.toMatch(/note|moyenne|matière/i);
    }
  });
  it("names the emoji of a buddy cheer, and only that", () => {
    expect(notificationText({ kind: "buddy_cheer", cheer: "👏" })).toBe(
      "t'envoie 👏 pour réviser aujourd'hui.",
    );
    expect(notificationText({ kind: "buddy_cheer", cheer: null })).toBe("t'encourage à réviser aujourd'hui.");
    expect(notificationText({ kind: "friend_request", cheer: "👏" })).not.toContain("👏");
  });

  it("counts unread ones", () => {
    expect(unreadCount([{ read: false }, { read: true }, { read: false }])).toBe(2);
    expect(unreadCount([])).toBe(0);
  });
});
