import { describe, expect, it } from "vitest";
import { isProtectedPath } from "@/lib/routes";
import { isLegalDraft, LEGAL_PAGES, MISSING_VALUE, shown, type Publisher } from "./publisher";

const COMPLETE: Publisher = {
  name: "Exemple",
  address: "1 rue de l'Exemple, 75000 Paris",
  contactEmail: "contact@example.org",
  director: "Exemple",
};

describe("legal publisher", () => {
  it("stays a draft while a single value is missing or blank", () => {
    expect(isLegalDraft(COMPLETE)).toBe(false);
    expect(isLegalDraft({ ...COMPLETE, address: null })).toBe(true);
    expect(isLegalDraft({ ...COMPLETE, contactEmail: "  " })).toBe(true);
  });

  it("never shows an empty value", () => {
    expect(shown(null)).toBe(MISSING_VALUE);
    expect(shown("")).toBe(MISSING_VALUE);
    expect(shown("Exemple")).toBe("Exemple");
  });

  it("keeps every legal page readable without an account", () => {
    for (const page of LEGAL_PAGES) expect(isProtectedPath(page.href)).toBe(false);
  });
});
