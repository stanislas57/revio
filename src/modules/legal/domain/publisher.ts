/**
 * Who publishes Revio, as shown on the legal pages. A `null` value is not known yet: the pages say
 * « À compléter », show a draft banner and ask search engines not to index them. Only the founders
 * can fill these in; never guess them.
 */
export type Publisher = {
  /**
   * Individual publishing outside any professional activity: the postal address is not shown, and the
   * legal notice says it was given to the host instead.
   */
  nonProfessional: boolean;
  /** Person or company responsible for the site and for the data. */
  name: string | null;
  /** Postal address of the publisher. */
  address: string | null;
  /** Public contact address for data requests and reports. */
  contactEmail: string | null;
  /** Person responsible for publication (« directeur de la publication »). */
  director: string | null;
};

export const PUBLISHER: Publisher = {
  nonProfessional: true,
  name: "Stanislas Humbert",
  address: null,
  contactEmail: "contact.revio@gmail.com",
  director: "Stanislas Humbert",
};

export const MISSING_VALUE = "À compléter";

export function isLegalDraft(publisher: Publisher): boolean {
  const { nonProfessional, name, address, contactEmail, director } = publisher;
  const required = [name, contactEmail, director, ...(nonProfessional ? [] : [address])];
  return required.some((value) => !value?.trim());
}

export function shown(value: string | null): string {
  return value?.trim() || MISSING_VALUE;
}

export function shownAddress({ nonProfessional, address }: Publisher): string {
  return nonProfessional ? "non publiée (éditeur non professionnel)" : shown(address);
}

export const LEGAL_UPDATED_ON = "4 décembre 2026";

export const LEGAL_PAGES = [
  { href: "/confidentialite", label: "Politique de confidentialité" },
  { href: "/conditions", label: "Conditions d'utilisation" },
  { href: "/mentions-legales", label: "Mentions légales" },
] as const;
