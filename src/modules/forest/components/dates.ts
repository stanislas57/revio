const utc = (iso: string) => new Date(`${iso}T00:00:00Z`);

/** "2026-06" → "juin 2026". */
export const monthName = (month: string) =>
  new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    utc(`${month}-01`),
  );

/** "2026-06-03" → "3 juin". */
export const dayName = (day: string) =>
  new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).format(utc(day));
