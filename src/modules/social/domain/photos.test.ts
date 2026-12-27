import { describe, expect, it } from "vitest";
import { canAddPhoto, parsePhotoDataUrl, photoCaptionSchema, photoTimeLeft } from "./photos";

const jpegHead = String.fromCharCode(0xff, 0xd8, 0xff, 0xe0) + "x".repeat(200);
const jpeg = `data:image/jpeg;base64,${btoa(jpegHead.padEnd(300, "y"))}`;
const webp = `data:image/webp;base64,${btoa("RIFF\u0000\u0000\u0000\u0000WEBPVP8 ".padEnd(300, "z"))}`;

describe("parsePhotoDataUrl", () => {
  it("accepts a real JPEG and a real WebP", () => {
    expect(parsePhotoDataUrl(jpeg)?.mime).toBe("image/jpeg");
    expect(parsePhotoDataUrl(webp)?.mime).toBe("image/webp");
  });
  it("refuses a file that lies about its format", () => {
    expect(parsePhotoDataUrl(jpeg.replace("image/jpeg", "image/webp"))).toBeNull();
    const png = `data:image/jpeg;base64,${btoa("\u0089PNG\r\n\u001a\n".padEnd(300, "p"))}`;
    expect(parsePhotoDataUrl(png)).toBeNull();
  });
  it("refuses other formats, broken base64 and too big pictures", () => {
    expect(parsePhotoDataUrl(jpeg.replace("image/jpeg", "image/gif"))).toBeNull();
    expect(parsePhotoDataUrl("data:image/jpeg;base64,@@@")).toBeNull();
    expect(parsePhotoDataUrl(`data:image/jpeg;base64,${"A".repeat(400_004)}`)).toBeNull();
    expect(parsePhotoDataUrl("https://exemple.fr/photo.jpg")).toBeNull();
  });
});

describe("photoCaptionSchema", () => {
  it("trims, allows an empty caption and refuses links", () => {
    expect(photoCaptionSchema.parse("  mon bureau  ")).toBe("mon bureau");
    expect(photoCaptionSchema.parse("   ")).toBeNull();
    expect(photoCaptionSchema.safeParse("viens sur discord.gg/abc").success).toBe(false);
    expect(photoCaptionSchema.safeParse("x".repeat(121)).success).toBe(false);
  });
});

describe("photoTimeLeft and canAddPhoto", () => {
  const now = Date.parse("2026-12-28T12:00:00Z");
  it("says what is left of the 24 hours", () => {
    expect(photoTimeLeft("2026-12-29T11:30:00Z", now)).toBe("encore 24 h");
    expect(photoTimeLeft("2026-12-28T12:40:00Z", now)).toBe("encore 40 min");
    expect(photoTimeLeft("2026-12-28T11:00:00Z", now)).toBe("bientôt effacée");
  });
  it("allows a photo during the 30 minutes after the session only", () => {
    expect(canAddPhoto("2026-12-28T11:45:00Z", now)).toBe(true);
    expect(canAddPhoto("2026-12-28T11:29:00Z", now)).toBe(false);
  });
});
