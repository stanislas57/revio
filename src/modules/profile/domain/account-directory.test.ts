import { describe, expect, it } from "vitest";
import { matchesQuery, summarize, type DirectoryRow } from "./account-directory";

const row = (over: Partial<DirectoryRow>): DirectoryRow => ({
  email: "alice@example.test",
  username: "alice",
  display_name: "Alice",
  school_name: "Lycée Victor Hugo",
  created_at: "2026-11-01T10:00:00Z",
  last_sign_in_at: null,
  ...over,
});

describe("account directory", () => {
  it("matches on e-mail, username, name or school, case-insensitively", () => {
    expect(matchesQuery(row({}), "ALICE@")).toBe(true);
    expect(matchesQuery(row({}), "victor")).toBe(true);
    expect(matchesQuery(row({}), "bob")).toBe(false);
    expect(matchesQuery(row({ username: null, school_name: null }), "  ")).toBe(true);
  });

  it("counts accounts, recent sign-ins and never-signed-in accounts", () => {
    const now = new Date("2026-11-29T12:00:00Z");
    const rows = [
      row({ last_sign_in_at: "2026-11-28T08:00:00Z" }),
      row({ last_sign_in_at: "2026-11-10T08:00:00Z" }),
      row({}),
    ];
    expect(summarize(rows, now)).toEqual({ total: 3, activeLast7Days: 1, neverSignedIn: 1 });
  });
});
