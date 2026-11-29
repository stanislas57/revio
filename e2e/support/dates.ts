/**
 * Dates of the e2e scenarios, in the time zone of a new account (Europe/Paris, the app's default).
 * Never `new Date().toISOString()`: it is the UTC day, one day behind Paris from 23:00 to 24:00 UTC (22:00 in summer),
 * so « Dans 2 jours » became « Demain » and the streaks counted the wrong day in that hour.
 */
const PARIS = "Europe/Paris";

/** Today as YYYY-MM-DD in Paris. */
export function parisToday(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: PARIS }).format(now);
}

/** The Paris date `days` days from today (negative for the past), as YYYY-MM-DD. */
export function parisDatePlus(days: number, now: Date = new Date()): string {
  const [y, m, d] = parisToday(now).split("-").map(Number) as [number, number, number];
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}
