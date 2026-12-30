import { describe, expect, it } from "vitest";
import { activeNavHref, NAV_ITEMS, PROFILE_HREF, REVISE_HREF, TABS_BEFORE_REVISE } from "./nav-items";

describe("the menu", () => {
  it("has the tabs of « Revio idéal »: Aujourd'hui and Notes, then Réviser, then Forêt and Amis (D-127)", () => {
    expect(NAV_ITEMS.map((i) => [i.label, i.href])).toEqual([
      ["Aujourd'hui", "/accueil"],
      ["Notes", "/notes"],
      ["Forêt", "/profil/foret"],
      ["Amis", "/social"],
    ]);
    expect(TABS_BEFORE_REVISE).toBe(2);
    expect(REVISE_HREF).toBe("/focus");
    expect(activeNavHref("/accueil", NAV_ITEMS)).toBe("/accueil");
  });

  it("has no entry for the agenda: the calendar was removed (D-84), the Revio advice lives on the home and Réviser", () => {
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
    for (const path of ["/profil", "/profil/statistiques", "/profil/trophees", "/focus"]) {
      expect(activeNavHref(path, NAV_ITEMS)).toBe("");
    }
  });

  it("does not match a route that only shares a prefix", () => {
    expect(activeNavHref("/notesx", NAV_ITEMS)).toBe("");
  });
});
