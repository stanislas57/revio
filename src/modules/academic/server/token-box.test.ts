import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));
const { canStoreSchoolTokens, openToken, sealToken } = await import("./token-box");

const KEY = Buffer.alloc(32, 7).toString("base64");

afterEach(() => vi.unstubAllEnvs());

describe("token box", () => {
  it("is off without a 32-byte key", () => {
    vi.stubEnv("SCHOOL_TOKEN_KEY", "");
    expect(canStoreSchoolTokens()).toBe(false);
    expect(() => sealToken("x")).toThrow();
    vi.stubEnv("SCHOOL_TOKEN_KEY", Buffer.alloc(16).toString("base64"));
    expect(canStoreSchoolTokens()).toBe(false);
  });
  it("seals and opens a token, never storing it in clear", () => {
    vi.stubEnv("SCHOOL_TOKEN_KEY", KEY);
    const sealed = sealToken("jeton-secret-pronote");
    expect(sealed.startsWith("v1.")).toBe(true);
    expect(sealed).not.toContain("jeton-secret-pronote");
    expect(sealToken("jeton-secret-pronote")).not.toBe(sealed);
    expect(openToken(sealed)).toBe("jeton-secret-pronote");
  });
  it("refuses an altered text or another key", () => {
    vi.stubEnv("SCHOOL_TOKEN_KEY", KEY);
    const sealed = sealToken("jeton");
    const parts = sealed.split(".");
    parts[3] = Buffer.from("autre").toString("base64url");
    expect(openToken(parts.join("."))).toBeNull();
    vi.stubEnv("SCHOOL_TOKEN_KEY", Buffer.alloc(32, 9).toString("base64"));
    expect(openToken(sealed)).toBeNull();
    expect(openToken("n'importe quoi")).toBeNull();
  });
});
