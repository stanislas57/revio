import { describe, expect, it } from "vitest";
import type { Duel } from "../contracts";
import { duelHeadline, duelPhase, featuredDuel } from "./duels";

const now = new Date("2026-11-29T12:00:00Z");
const base: Duel = {
  id: "d",
  sheetId: "s",
  title: "Histoire",
  other: { id: "n", username: "nour", displayName: "Nour", avatarUrl: null },
  iChallenged: false,
  myAnswered: 0,
  myScore: 0,
  otherAnswered: 0,
  otherScore: null,
  createdAt: "2026-11-29T10:00:00Z",
  expiresAt: "2026-12-01T10:00:00Z",
  finishedAt: null,
};
const finished = { ...base, myAnswered: 5, otherAnswered: 5, finishedAt: "2026-11-29T11:00:00Z" };

describe("duels", () => {
  it("tells the phase", () => {
    expect(duelPhase(base, now)).toBe("to_play");
    expect(duelPhase({ ...base, myAnswered: 5 }, now)).toBe("waiting");
    expect(duelPhase(finished, now)).toBe("finished");
    expect(duelPhase({ ...base, expiresAt: "2026-11-29T11:59:00Z" }, now)).toBe("expired");
  });

  it("says who won", () => {
    expect(duelHeadline({ ...finished, myScore: 4, otherScore: 5 }, "Nour", now)).toBe("Nour t'a battu·e");
    expect(duelHeadline({ ...finished, myScore: 5, otherScore: 3 }, "Nour", now)).toBe("Tu as battu Nour");
    expect(duelHeadline({ ...finished, myScore: 3, otherScore: 3 }, "Nour", now)).toBe("Égalité avec Nour");
    expect(duelHeadline(base, "Nour", now)).toBe("Nour te défie");
  });

  it("features a duel to play before a finished one, and nothing otherwise", () => {
    expect(featuredDuel([finished, { ...base, id: "p" }], now)?.id).toBe("p");
    expect(featuredDuel([finished], now)?.id).toBe("d");
    expect(featuredDuel([{ ...base, myAnswered: 5 }], now)).toBeNull();
  });
});
