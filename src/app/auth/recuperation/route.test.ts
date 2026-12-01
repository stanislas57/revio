import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const set = vi.fn();
vi.mock("next/headers", () => ({ cookies: async () => ({ set }) }));
const exchangeCodeForSession = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ auth: { exchangeCodeForSession } }),
}));

vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

import { GET } from "./route";

const open = async (query: string) =>
  GET(new NextRequest(`https://revio.test/auth/recuperation${query}`)).then(
    () => null,
    (error: Error) => error.message.replace("REDIRECT ", ""),
  );
const exchanged = (redirectType: string | null) => ({
  data: { user: { id: "u1" }, redirectType },
  error: null,
});
const REFUSED = "/mot-de-passe-oublie?erreur=lien";

beforeEach(() => {
  set.mockClear();
  exchangeCodeForSession.mockReset();
});

describe("reset link target", () => {
  it("opens the new password screen, ignoring any destination in the URL", async () => {
    exchangeCodeForSession.mockResolvedValue(exchanged("recovery"));
    expect(await open("?code=abc&suite=https://evil.test&next=//evil.test")).toBe("/nouveau-mot-de-passe");
    expect(set).toHaveBeenCalledWith("revio-recovery", "u1", expect.objectContaining({ httpOnly: true }));
  });

  it.each([
    ["no code", "?error=access_denied&error_code=otp_expired", exchanged("recovery")],
    ["a refused code", "?code=abc", { data: { user: null, redirectType: null }, error: { code: "x" } }],
    ["a code that is not from a reset", "?code=abc", exchanged(null)],
  ])("refuses %s without marking the session", async (_case, query, result) => {
    exchangeCodeForSession.mockResolvedValue(result);
    expect(await open(query)).toBe(REFUSED);
    expect(set).not.toHaveBeenCalled();
  });
});
