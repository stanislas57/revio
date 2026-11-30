/**
 * Today in Paris (the default time zone of a new account) plus `days`, as YYYY-MM-DD.
 * A UTC date is one day behind between midnight in Paris and midnight UTC.
 */
export function parisDay(days = 0, now = new Date()): string {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(now);
  const date = new Date(`${today}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}
