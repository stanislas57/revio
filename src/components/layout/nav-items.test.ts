import { describe, expect, it } from "vitest";
import { activeNavHref, NAV_ITEMS, PROFILE_HREF, REVISE_HREF } from "./nav-items";

describe("the menu", () => {
  it("has four tabs, in order, Notes right after the home and the forest after Social (with Réviser, five targets)", () => {
    expect(NAV_ITEMS.map((i) => [i.label, i.href])).toEqual([
      ["Accueil", "/accueil"],
      ["Notes", "/notes"],
      ["Social", "/social"],
      ["Forêt", "/profil/foret"],
    ]);
    expect(REVISE_HREF).toBe("/focus");
  });

  it("has no entry for the agenda any more: it stays at /agenda, reached from the home, Réviser and the tests of Notes", () => {
    expect(NAV_ITEMS.some((i) => i.href === "/agenda")).toBe(false);
    expect(activeNavHref("/agenda", NAV_ITEMS)).toBe("");
  });

  it("leads to the profile from the avatar of the header, not from a tab", () => {
    expect(PROFILE_HREF).toBe("/profil");
    expect(NAV_ITEMS.some((i) => i.href === PROFILE_HREF)).toBe(false);
  });
});

describe("activeNavHref", () => {
  it("picks the exact entry", () => {
    expect(activeNavHref("/social", NAV_ITEMS)).toBe("/social");
    expect(activeNavHref("/notes", NAV_ITEMS)).toBe("/notes");
  });

  it("keeps a sub-page on its entry", () => {
    expect(activeNavHref("/notes/simulateur", NAV_ITEMS)).toBe("/notes");
    expect(activeNavHref("/social/classement", NAV_ITEMS)).toBe("/social");
    expect(activeNavHref("/social/amis/42", NAV_ITEMS)).toBe("/social");
  });

  it("keeps the forest on its tab, not on the profile", () => {
    expect(activeNavHref("/profil/foret", NAV_ITEMS)).toBe("/profil/foret");
  });

  it("marks no entry on the pages that have none (profile, statistics, Focus)", () => {
    for (const path of ["/profil", "/profil/statistiques", "/profil/trophees", "/focus", "/apercu"]) {
      expect(activeNavHref(path, NAV_ITEMS)).toBe("");
    }
  });

  it("does not match a route that only shares a prefix", () => {
    expect(activeNavHref("/notesx", NAV_ITEMS)).toBe("");
  });
});
