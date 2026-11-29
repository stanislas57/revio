/**
 * Password policy for new accounts (sign-up). Pure and client-safe: the same
 * rules drive the live checklist in the form and the server-side Zod check.
 * Sign-in does not apply them, so accounts created before the policy still work.
 */

export const PASSWORD_MIN_LENGTH = 12;
/** bcrypt (used by Supabase Auth) ignores everything after 72 bytes. */
export const PASSWORD_MAX_BYTES = 72;

export type PasswordRule = { id: string; label: string; test: (password: string) => boolean };

export const PASSWORD_RULES: readonly PasswordRule[] = [
  {
    id: "length",
    label: `Au moins ${PASSWORD_MIN_LENGTH} caractères`,
    test: (p) => [...p].length >= PASSWORD_MIN_LENGTH,
  },
  { id: "lower", label: "Une lettre minuscule", test: (p) => /\p{Ll}/u.test(p) },
  { id: "upper", label: "Une lettre majuscule", test: (p) => /\p{Lu}/u.test(p) },
  { id: "digit", label: "Un chiffre", test: (p) => /\d/.test(p) },
  {
    id: "symbol",
    label: "Un caractère spécial (! ? @ # - …)",
    test: (p) => /[^\p{L}\p{N}\s]/u.test(p),
  },
];

/** Frequent passwords and patterns that pass the character rules but are still guessed first. */
const COMMON_FRAGMENTS = ["password", "motdepasse", "azerty", "qwerty", "123456", "revio", "abcdef"];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

/** Returns the list of French error messages; empty means the password is accepted. */
export function passwordIssues(password: string, email?: string): string[] {
  const issues = PASSWORD_RULES.filter((rule) => !rule.test(password)).map((rule) => rule.label);
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    issues.push("72 octets maximum (environ 72 caractères sans accents)");
  }
  if (/^\s|\s$/.test(password)) issues.push("Pas d'espace au début ni à la fin");
  if (/(.)\1{3,}/u.test(password)) issues.push("Pas le même caractère 4 fois de suite");

  const flat = normalize(password);
  if (COMMON_FRAGMENTS.some((fragment) => flat.includes(fragment))) {
    issues.push("Évite les mots de passe courants (password, azerty, 123456…)");
  }
  const localPart = normalize(email?.split("@")[0] ?? "");
  if (localPart.length >= 3 && flat.includes(localPart)) {
    issues.push("Ne doit pas contenir ton adresse e-mail");
  }
  return issues;
}

export function isStrongPassword(password: string, email?: string): boolean {
  return passwordIssues(password, email).length === 0;
}
