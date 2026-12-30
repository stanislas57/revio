import { ImageResponse } from "next/og";
import { AppIconArt } from "./app-icon-art";

// The home screen icons (D-137), drawn at build time: no image file, no third party.
const ICONS = {
  "192": { size: 192, padding: 0 },
  "512": { size: 512, padding: 0 },
  maskable: { size: 512, padding: 48 },
} as const;

export const contentType = "image/png";

export function generateImageMetadata() {
  return Object.entries(ICONS).map(([id, icon]) => ({
    id,
    contentType,
    size: { width: icon.size, height: icon.size },
  }));
}

export default async function Icon({ id }: { id: Promise<string> }) {
  const key = (await id) as keyof typeof ICONS;
  const icon = ICONS[key] ?? ICONS["192"];
  return new ImageResponse(<AppIconArt size={icon.size} padding={icon.padding} />, {
    width: icon.size,
    height: icon.size,
  });
}
