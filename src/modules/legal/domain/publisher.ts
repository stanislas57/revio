/**
 * Who publishes Revio, as shown on the legal pages. A `null` value is not known yet: the pages say
 * « À compléter », show a draft banner and ask search engines not to index them. Only the founders
 * can fill these in; never guess them.
 */
export type Publisher = {
  /** Person or company responsible for the site and for the data. */
  name: string | null;
  /** Postal address of the publisher. */
  address: string | null;
  /** Public contact address for data requests and reports. */
  contactEmail: string | null;
  /** Person responsible for publication (« directeur de la publication »). */
  director: string | null;
};

export const PUBLISHER: Publisher = { name: null, address: null, contactEmail: null, director: null };

export const MISSING_VALUE = "À compléter";

export function isLegalDraft(publisher: Publisher): boolean {
  return Object.values(publisher).some((value) => !value?.trim());
}

export function shown(value: string | null): string {
  return value?.trim() || MISSING_VALUE;
}

export const LEGAL_UPDATED_ON = "3 décembre 2026";

export const LEGAL_PAGES = [
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/conditions", label: "Conditions d'utilisation" },
  { href: "/mentions-legales", label: "Mentions légales" },
] as const;
