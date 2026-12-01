import { describe, expect, it } from "vitest";
import { newPasswordSchema, resetRequestSchema } from "../schemas";
import { isPasswordResetEnabled } from "./password-reset";

const STRONG = "Bleu-Cerise-42!";

describe("password reset rules", () => {
  it("is off unless the variable is exactly 'true'", () => {
    expect(isPasswordResetEnabled("true")).toBe(true);
    for (const value of [undefined, "", "false", "1", "TRUE"])
      expect(isPasswordResetEnabled(value)).toBe(false);
  });

  it("validates the requested address", () => {
    expect(resetRequestSchema.safeParse({ email: "a@example.test" }).success).toBe(true);
    for (const email of ["", "abc", null])
      expect(resetRequestSchema.safeParse({ email }).success).toBe(false);
  });

  it("applies the sign-up policy to the new password, including the e-mail rule", () => {
    const schema = newPasswordSchema("lucas.martin@example.test");
    expect(schema.safeParse({ password: STRONG, confirmation: STRONG }).success).toBe(true);
    for (const password of ["court", "Lucas.Martin-2026!"]) {
      const result = schema.safeParse({ password, confirmation: password });
      expect(result.error?.issues[0]?.message).toMatch(/^Mot de passe trop faible/);
    }
  });

  it("requires the same password twice", () => {
    const result = newPasswordSchema().safeParse({ password: STRONG, confirmation: `${STRONG}x` });
    expect(result.error?.issues[0]?.message).toBe("Les deux saisies ne sont pas identiques.");
  });
});
