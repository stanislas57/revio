/** French display helpers. Rounding only happens here, never in calculations. */

const averageFormat = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const compactFormat = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const percentFormat = new Intl.NumberFormat("fr-FR", { style: "percent", maximumFractionDigits: 0 });

/** 12.345 → "12,35". */
export function formatAverage(value: number): string {
  return averageFormat.format(value);
}

/** 4 → "4", 1.5 → "1,5". */
export function formatCoefficient(value: number): string {
  return compactFormat.format(value);
}

/** 0.2 → "20 %" (with a regular non-breaking space). */
export function formatPercent(value: number): string {
  return percentFormat.format(value).replace(/\s/g, "\u00a0");
}

/** Grade with its scale: (15, 20) → "15/20". */
export function formatGrade(value: number, maxValue: number): string {
  return `${compactFormat.format(value)}/${compactFormat.format(maxValue)}`;
}

/** Parses "12,5" or "12.5" into 12.5; returns NaN for anything else. */
export function parseDecimal(input: string): number {
  const normalised = input.trim().replace(/\s/g, "").replace(",", ".");
  if (!/^-?\d+(\.\d+)?$/.test(normalised)) return Number.NaN;
  return Number(normalised);
}

const oneDecimal = new Intl.NumberFormat("fr-FR", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
/** 13.84 → "13,8": the figure of the lists and cards (the detail of a subject keeps two decimals). */
export function formatAverage1(value: number): string {
  return oneDecimal.format(value);
}
/** +0.6 → "+0,6", -0.3 → "−0,3" (a real minus sign), 0 → "0,0". */
export function formatDelta1(value: number): string {
  const s = oneDecimal.format(Math.abs(value));
  return value > 0.049 ? `+${s}` : value < -0.049 ? `−${s}` : s;
}
/** ("08:00:00", "10:00:00") → "8:00 – 10:00"; null when the hours are not known. */
export function formatHours(startTime: string | null, endTime: string | null): string | null {
  if (startTime === null || endTime === null) return null;
  const short = (t: string) => t.slice(0, 5).replace(/^0/, "");
  return `${short(startTime)} – ${short(endTime)}`;
}

/** 90 → "1 h 30", 420 → "7 h", 45 → "45 min". */
export function formatMinutes(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return h === 0 ? `${m} min` : m === 0 ? `${h} h` : `${h} h ${String(m).padStart(2, "0")}`;
}
