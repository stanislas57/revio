import "server-only";
import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypts the Pronote session token before it is stored (D-110): AES-256-GCM with the SCHOOL_TOKEN_KEY server
 * variable (32 random bytes, in base64). The key is never in the database, the repository or the browser; without it,
 * the stored text is useless. Format: `v1.<iv>.<tag>.<ciphertext>`, each part in base64url.
 */

function key(): Buffer | null {
  const raw = process.env.SCHOOL_TOKEN_KEY;
  if (!raw) return null;
  const buf = Buffer.from(raw, "base64");
  return buf.length === 32 ? buf : null;
}

/** Whether the server can keep a school token: without the key, the Pronote link is not offered. */
export function canStoreSchoolTokens(): boolean {
  return key() !== null;
}

export function sealToken(plain: string): string {
  const k = key();
  if (!k) throw new Error("SCHOOL_TOKEN_KEY is missing or not 32 bytes");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", k, iv);
  const data = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  return ["v1", iv, cipher.getAuthTag(), data]
    .map((p) => (typeof p === "string" ? p : p.toString("base64url")))
    .join(".");
}

/** Null when the text was not sealed with the current key (changed key, altered text). */
export function openToken(sealed: string): string | null {
  const k = key();
  const [version, iv, tag, data] = sealed.split(".");
  if (!k || version !== "v1" || !iv || !tag || !data) return null;
  try {
    const decipher = createDecipheriv("aes-256-gcm", k, Buffer.from(iv, "base64url"));
    decipher.setAuthTag(Buffer.from(tag, "base64url"));
    return Buffer.concat([decipher.update(Buffer.from(data, "base64url")), decipher.final()]).toString(
      "utf8",
    );
  } catch {
    return null;
  }
}
