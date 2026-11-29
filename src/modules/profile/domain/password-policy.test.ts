import { describe, expect, it } from "vitest";
import { isStrongPassword, passwordIssues, PASSWORD_RULES } from "./password-policy";

describe("password policy", () => {
  it("accepts a long mixed password", () => {
    expect(passwordIssues("Bleu-Cerise-42!")).toEqual([]);
    expect(isStrongPassword("Gâteau_Volcan_7")).toBe(true);
  });

  it.each([
    ["too short", "Ab1!xyz"],
    ["no uppercase", "bleu-cerise-42!"],
    ["no lowercase", "BLEU-CERISE-42!"],
    ["no digit", "Bleu-Cerise-Kiwi!"],
    ["no symbol", "BleuCerise42Kiwi"],
  ])("rejects a password with %s", (_case, password) => {
    expect(isStrongPassword(password)).toBe(false);
  });

  it("rejects common fragments, even disguised", () => {
    expect(passwordIssues("Mon-Password-2026")).toContain(
      "Évite les mots de passe courants (password, azerty, 123456…)",
    );
    expect(isStrongPassword("Azerty-Kiwi-99")).toBe(false);
    expect(isStrongPassword("Kiwi!1234567X")).toBe(false);
  });

  it("rejects a password containing the e-mail local part", () => {
    expect(passwordIssues("Lucas.Martin-2026!", "lucas.martin@example.test")).toContain(
      "Ne doit pas contenir ton adresse e-mail",
    );
    expect(isStrongPassword("Bleu-Cerise-42!", "lucas.martin@example.test")).toBe(true);
  });

  it("rejects repeated characters, edge spaces and more than 72 bytes", () => {
    expect(isStrongPassword("Bleu-Ceriseeee-42")).toBe(false);
    expect(isStrongPassword(" Bleu-Cerise-42!")).toBe(false);
    expect(isStrongPassword(`Bl-1${"é".repeat(40)}`)).toBe(false);
  });

  it("exposes one checklist rule per character requirement", () => {
    expect(PASSWORD_RULES.map((r) => r.id)).toEqual(["length", "lower", "upper", "digit", "symbol"]);
  });
});
