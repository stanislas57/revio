"use client";

import { useSyncExternalStore } from "react";
import { WeekGridDesktop, type WeekGridProps } from "./week-grid-desktop";
import { WeekGridPhone } from "./week-grid-phone";

/** Under 640 px (Tailwind's `sm`): the grid for a phone, with zoom (D-46). */
const PHONE = "(max-width: 639px)";

const subscribe = (onChange: () => void) => {
  const mq = window.matchMedia(PHONE);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
};

/**
 * The week of the agenda. Two grids, one at a time (never both in the page): the design's roomy grid from 640 px,
 * and on a phone a grid that keeps the whole week on the screen and zooms (see `WeekGridPhone`). The server does not
 * know the width, so it sends an empty frame of the same height and the right grid appears at once on the device.
 */
export function WeekGrid(props: WeekGridProps) {
  const phone = useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE).matches,
    () => null,
  );
  if (phone === null) return <section aria-label="Semaine" className="min-h-[640px]" />;
  return phone ? <WeekGridPhone {...props} /> : <WeekGridDesktop {...props} />;
}
