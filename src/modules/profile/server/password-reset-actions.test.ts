import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { RESET_REQUESTED_MESSAGE } from "../domain/password-reset";

vi.mock("server-only", () => ({}));

const jar = new Map<string, string>();
const cookieStore = {
  get: (name: string) => (jar.has(name) ? { name, value: jar.get(name) } : undefined),
  set: (name: string, value: string) => void jar.set(name, value),
  delete: (name: string) => void jar.delete(name),
};
vi.mock("next/headers", () => ({
  cookies: async () => cookieStore,
  headers: async () => new Headers({ origin: "https://revio.test" }),
}));
vi.mock("next/navigation", () => ({
  redirect: (url: string) => {
    throw new Error(`REDIRECT ${url}`);
  },
}));

type AuthError = { status: number; code: string } | null;
const auth = {
  resetPasswordForEmail: vi.fn(async () => ({ error: null as AuthError })),
  getUser: vi.fn(async () => ({
    data: { user: { id: "u1", email: "lucas@example.test" } as { id: string; email: string } | null },
    error: null as AuthError,
  })),
  updateUser: vi.fn(async () => ({ error: null as AuthError })),
  signOut: vi.fn(async () => ({ error: null as AuthError })),
};
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth }) }));

import { requestPasswordReset, updatePassword } from "./password-reset-actions";

const form = (fields: Record<string, string>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) data.set(key, value);
  return data;
};
const STRONG = "Bleu-Cerise-42!";
const newPassword = (password = STRONG, confirmation = password) =>
  updatePassword(undefined, form({ password, confirmation }));

beforeEach(() => {
  jar.clear();
  vi.clearAllMocks();
  vi.stubEnv("PASSWORD_RESET_ENABLED", "true");
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("requestPasswordReset", () => {
  const request = (email: string) => requestPasswordReset(undefined, form({ email }));

  it("asks Supabase with a fixed return path on the current site", async () => {
    expect(await request("lucas@example.test")).toEqual({ info: RESET_REQUESTED_MESSAGE });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith("lucas@example.test", {
      redirectTo: "https://revio.test/auth/recuperation",
    });
  });

  it.each([
    { status: 429, code: "over_email_send_rate_limit" },
    { status: 400, code: "email_address_not_authorized" },
    { status: 500, code: "unexpected_failure" },
  ])("answers the same when Supabase fails ($code), and logs no address", async (error) => {
    auth.resetPasswordForEmail.mockResolvedValueOnce({ error });
    expect(await request("lucas@example.test")).toEqual({ info: RESET_REQUESTED_MESSAGE });
    expect(JSON.stringify(vi.mocked(console.error).mock.calls)).not.toContain("lucas");
  });

  it("does not ask twice in a minute for the same address, but does for a corrected one", async () => {
    await request("lucas@example.test");
    expect(await request("Lucas@example.test")).toEqual({ info: RESET_REQUESTED_MESSAGE });
    expect(auth.resetPasswordForEmail).toHaveBeenCalledTimes(1);
    await request("lucas2@example.test");
    expect(auth.resetPasswordForEmail).toHaveBeenCalledTimes(2);
    expect([...jar.values()].join()).not.toContain("lucas");
  });

  it("refuses an invalid address and does nothing when the feature is off", async () => {
    expect(await request("pas-une-adresse")).toEqual({ error: "Adresse e-mail invalide." });
    vi.stubEnv("PASSWORD_RESET_ENABLED", "");
    expect((await request("lucas@example.test"))?.error).toMatch(/pas encore disponible/);
    expect(auth.resetPasswordForEmail).not.toHaveBeenCalled();
  });
});

describe("updatePassword", () => {
  beforeEach(() => void jar.set("revio-recovery", "u1"));

  it("saves the password, signs every device out and goes back to sign-in", async () => {
    await expect(newPassword()).rejects.toThrow("REDIRECT /connexion?motdepasse=modifie");
    expect(auth.updateUser).toHaveBeenCalledWith({ password: STRONG });
    expect(auth.signOut).toHaveBeenCalledWith();
    expect(jar.has("revio-recovery")).toBe(false);
  });

  it.each([
    ["no marker", () => jar.clear()],
    ["another user's marker", () => jar.set("revio-recovery", "u2")],
    [
      "no session",
      () => auth.getUser.mockResolvedValueOnce({ data: { user: null }, error: { status: 401, code: "x" } }),
    ],
  ])("changes nothing with %s", async (_case, arrange) => {
    arrange();
    expect((await newPassword())?.error).toMatch(/plus valable/);
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it("refuses a weak or mistyped password without calling Supabase", async () => {
    expect((await newPassword("court"))?.error).toMatch(/trop faible/);
    expect((await newPassword(STRONG, "autre"))?.error).toBe("Les deux saisies ne sont pas identiques.");
    expect(auth.updateUser).not.toHaveBeenCalled();
  });

  it.each([
    ["same_password", /différent de l'ancien/],
    ["weak_password", /trop faible/],
    ["unexpected_failure", /Modification impossible/],
  ])("explains %s and keeps the link usable for a retry", async (code, message) => {
    auth.updateUser.mockResolvedValueOnce({ error: { status: 422, code } });
    expect((await newPassword())?.error).toMatch(message);
    expect(jar.get("revio-recovery")).toBe("u1");
    expect(auth.signOut).not.toHaveBeenCalled();
  });
});
