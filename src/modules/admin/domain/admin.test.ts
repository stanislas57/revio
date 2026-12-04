import { describe, expect, it } from "vitest";
import { isTrackable, normalizeTrackedPath, pageLabel } from "./page-path";
import {
  countPages,
  formatStudyTime,
  lastActivity,
  parsePeriod,
  summarizeMembers,
  summarizeTraffic,
} from "./stats";

describe("normalizeTrackedPath", () => {
  it("keeps readable paths", () => {
    expect(normalizeTrackedPath("/")).toBe("/");
    expect(normalizeTrackedPath("/accueil")).toBe("/accueil");
    expect(normalizeTrackedPath("/calculateur/note-a-viser")).toBe("/calculateur/note-a-viser");
  });

  it("drops the query string and the hash", () => {
    expect(normalizeTrackedPath("/connexion?mode=inscription")).toBe("/connexion");
    expect(normalizeTrackedPath("/notes#maths")).toBe("/notes");
  });

  it("hides identifiers and invitation codes", () => {
    expect(normalizeTrackedPath("/social/profil/3f2b1c9e-1234-4abc-9def-0123456789ab")).toBe(
      "/social/profil/:id",
    );
    expect(normalizeTrackedPath("/invite/abcdef")).toBe("/invite/:code");
    expect(normalizeTrackedPath("/notes/x7k2p9q4")).toBe("/notes/:id");
  });

  it("refuses what the database would refuse", () => {
    expect(normalizeTrackedPath("notes")).toBeNull();
    expect(normalizeTrackedPath("/é")).toBeNull();
    expect(normalizeTrackedPath(`/${"a".repeat(250)}`)).toBeNull();
    expect(normalizeTrackedPath("/%E0%A4%A")).toBeNull();
  });

  it("never counts the console", () => {
    expect(isTrackable("/admin")).toBe(false);
    expect(isTrackable("/admin/audience")).toBe(false);
    expect(isTrackable("/administration")).toBe(true);
  });

  it("names known pages", () => {
    expect(pageLabel("/focus")).toBe("Focus");
    expect(pageLabel("/inconnu")).toBe("/inconnu");
  });
});

describe("stats", () => {
  it("parses the period", () => {
    expect(parsePeriod("7")).toBe(7);
    expect(parsePeriod(["90"])).toBe(90);
    expect(parsePeriod("12")).toBe(30);
    expect(parsePeriod(undefined)).toBe(30);
  });

  it("sums the traffic", () => {
    const day = (d: string, views: number, members: number) => ({
      day: d,
      views,
      member_views: members,
      visitor_views: views - members,
      active_members: members ? 1 : 0,
    });
    const s = summarizeTraffic([day("2026-12-01", 3, 2), day("2026-12-02", 5, 0), day("2026-12-03", 0, 0)]);
    expect(s).toMatchObject({ views: 8, memberViews: 2, visitorViews: 6, averageDailyMembers: 0.3 });
    expect(s.busiestDay?.day).toBe("2026-12-02");
    expect(summarizeTraffic([]).busiestDay).toBeNull();
  });

  it("counts pages", () => {
    expect(countPages([{ path: "/b" }, { path: "/a" }, { path: "/b" }, { path: "/c" }])).toEqual([
      { path: "/b", views: 2 },
      { path: "/a", views: 1 },
      { path: "/c", views: 1 },
    ]);
  });

  it("finds the last activity", () => {
    expect(lastActivity({ last_seen_at: null, last_sign_in_at: null })).toBeNull();
    expect(
      lastActivity({ last_seen_at: "2026-12-03T10:00:00Z", last_sign_in_at: "2026-12-01T10:00:00Z" }),
    ).toBe("2026-12-03T10:00:00Z");
  });

  it("summarizes members over the last week", () => {
    const now = new Date("2026-12-10T12:00:00Z");
    const row = (created: string, seen: string | null, xp: number) => ({
      created_at: created,
      last_seen_at: seen,
      last_sign_in_at: null,
      total_xp: xp,
      total_study_seconds: 600,
      completed_sessions: 1,
    });
    expect(
      summarizeMembers(
        [row("2026-12-09T00:00:00Z", "2026-12-10T08:00:00Z", 100), row("2026-11-01T00:00:00Z", null, 50)],
        now,
      ),
    ).toEqual({ activeWeek: 1, newWeek: 1, totalXp: 150, studySeconds: 1200, completedSessions: 2 });
  });

  it("formats study time", () => {
    expect(formatStudyTime(0)).toBe("0 min");
    expect(formatStudyTime(45 * 60)).toBe("45 min");
    expect(formatStudyTime(125 * 60)).toBe("2 h 05");
  });
});
