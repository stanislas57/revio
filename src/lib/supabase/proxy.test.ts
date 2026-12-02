import { beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

// The session proxy and the redirect loop of a stale session: the token still reads as valid (`getClaims`) while the
// server refuses it (`getUser`), e.g. after the account was deleted or the sessions were closed everywhere.
const auth = {
  getClaims: vi.fn(),
  getUser: vi.fn(),
  signOut: vi.fn(),
};
vi.mock("@supabase/ssr", () => ({ createServerClient: () => ({ auth }) }));
vi.mock("@/lib/env", () => ({
  getPublicEnv: () => ({ NEXT_PUBLIC_SUPABASE_URL: "http://x", NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "k" }),
}));

import { updateSession } from "./proxy";

const request = (path: string) => new NextRequest(new URL(path, "https://revio.test"));

beforeEach(() => {
  auth.getClaims.mockReset();
  auth.getUser.mockReset();
  auth.signOut.mockReset().mockResolvedValue({ error: null });
});

describe("updateSession", () => {
  it("sends a visitor without a token from a protected page to the login", async () => {
    auth.getClaims.mockResolvedValue({ data: null });
    const res = await updateSession(request("/accueil"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/connexion");
  });

  it("sends a signed-in person away from the login to the home", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
    auth.getUser.mockResolvedValue({ data: { user: { id: "u1" } }, error: null });
    const res = await updateSession(request("/connexion"));
    expect(res.status).toBe(307);
    expect(new URL(res.headers.get("location")!).pathname).toBe("/accueil");
    expect(auth.signOut).not.toHaveBeenCalled();
  });

  it("does NOT bounce a stale session between the login and the home: the login form opens and the session is dropped", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "ghost" } } });
    auth.getUser.mockResolvedValue({
      data: { user: null },
      error: { message: "User from sub claim in JWT does not exist" },
    });
    const res = await updateSession(request("/connexion"));
    expect(res.status).toBe(200);
    expect(res.headers.get("location")).toBeNull();
    expect(auth.signOut).toHaveBeenCalledWith({ scope: "local" });
  });

  it("lets a signed-in person open a protected page (the page itself asks the server)", async () => {
    auth.getClaims.mockResolvedValue({ data: { claims: { sub: "u1" } } });
    const res = await updateSession(request("/notes"));
    expect(res.status).toBe(200);
    expect(auth.getUser).not.toHaveBeenCalled();
  });
});
