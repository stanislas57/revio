/**
 * End-of-session photo rules (pure, D-109). Revio conventions, mirrored by the database (migration
 * 20261229100000_post_photos.sql): keep both in sync.
 */

import { z } from "zod";
import { hasLink } from "./comments";

/** The photo lives this long, then it is deleted. */
export const PHOTO_TTL_HOURS = 24;
/** A photo can be added this long after the end of the session (« sur le moment »). */
export const PHOTO_WINDOW_MINUTES = 30;
export const PHOTO_CAPTION_MAX = 120;
/** Upper bound of the base64 text stored (the database refuses more). */
export const PHOTO_MAX_BASE64 = 400_000;
/** The longest side after the browser re-encodes the picture. */
export const PHOTO_MAX_SIDE = 1080;

export type PhotoMime = "image/jpeg" | "image/webp";

const DATA_URL = /^data:(image\/jpeg|image\/webp);base64,([A-Za-z0-9+/]+={0,2})$/;

/**
 * Reads a `data:` URL made by the browser and checks it really is a JPEG or a WebP of a bounded size (by its first
 * bytes, not by what it claims). Returns null when it is not acceptable.
 */
export function parsePhotoDataUrl(dataUrl: string): { mime: PhotoMime; base64: string } | null {
  if (dataUrl.length > PHOTO_MAX_BASE64 + 40) return null;
  const match = DATA_URL.exec(dataUrl);
  if (!match) return null;
  const mime = match[1] as PhotoMime;
  const base64 = match[2]!;
  if (base64.length < 100 || base64.length > PHOTO_MAX_BASE64 || base64.length % 4 !== 0) return null;
  const head = atob(base64.slice(0, 24));
  const bytes = [...head].map((c) => c.charCodeAt(0));
  const isJpeg = bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  const isWebp = head.startsWith("RIFF") && head.slice(8, 12) === "WEBP";
  if ((mime === "image/jpeg" && !isJpeg) || (mime === "image/webp" && !isWebp)) return null;
  return { mime, base64 };
}

export const photoCaptionSchema = z
  .string()
  .trim()
  .max(PHOTO_CAPTION_MAX, { error: `${PHOTO_CAPTION_MAX} caractères maximum.` })
  .refine((v) => !hasLink(v), { error: "Les liens ne sont pas autorisés dans la légende." })
  .transform((v) => (v === "" ? null : v));

/** « encore 23 h », « encore 40 min », « bientôt effacée »: what is left of the photo's life. */
export function photoTimeLeft(expiresAt: string, now = Date.now()): string {
  const minutes = Math.floor((Date.parse(expiresAt) - now) / 60_000);
  if (Number.isNaN(minutes) || minutes <= 0) return "bientôt effacée";
  if (minutes < 60) return `encore ${minutes} min`;
  return `encore ${Math.ceil(minutes / 60)} h`;
}

/** Whether the author can still add a photo to a post published at `createdAt`. */
export function canAddPhoto(createdAt: string, now = Date.now()): boolean {
  const age = now - Date.parse(createdAt);
  return age >= 0 && age < PHOTO_WINDOW_MINUTES * 60_000;
}
