/** Swipe-down of a bottom sheet (D-150): pure rules, the component only measures. */

/** Past this share of the sheet's height, letting go closes it. */
export const CLOSE_RATIO = 0.3;
/** A quick flick (px/ms downwards) closes it whatever the distance. */
export const FLICK_SPEED = 0.6;

/** How far the sheet follows the finger: 1:1 downwards, a little resistance upwards (it cannot go higher). */
export function sheetOffset(dy: number): number {
  return dy >= 0 ? dy : -Math.min(12, Math.sqrt(-dy) * 2);
}

/** Whether letting go at this offset and speed closes the sheet. */
export function shouldClose(offset: number, height: number, speed: number): boolean {
  if (offset <= 0) return false;
  return offset > height * CLOSE_RATIO || speed > FLICK_SPEED;
}
