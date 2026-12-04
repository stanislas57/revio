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

/**
 * The week the agenda scenarios fill with events: it starts on the Monday that falls between the 7th and the
 * 13th of a month, 2 to 7 weeks from now. Never a literal date: free slots only exist in the future, and the day
 * picker of an event reaches about a year ahead. The whole week and the Monday after stay in one month (no
 * « 1er »), and anything dated a few days from today falls before it.
 */
export function agendaWeek(now: Date = new Date()) {
  for (let ahead = 14; ; ahead++) {
    const monday = new Date(`${parisDatePlus(ahead, now)}T00:00:00Z`);
    if (monday.getUTCDay() !== 1 || monday.getUTCDate() < 7 || monday.getUTCDate() > 13) continue;
    const french = (date: Date, options: Intl.DateTimeFormatOptions) =>
      new Intl.DateTimeFormat("fr-FR", { ...options, timeZone: "UTC" }).format(date);
    /** The day `offset` days after that Monday (0 = Monday, 7 = the next Monday). */
    const day = (offset: number) => {
      const date = new Date(monday.getTime() + offset * 86_400_000);
      const number = date.getUTCDate();
      const monthYear = french(date, { month: "long", year: "numeric" });
      return {
        iso: date.toISOString().slice(0, 10),
        number,
        /** « 7 décembre 2026 » */
        date: `${number} ${monthYear}`,
        /** « lundi 7 décembre 2026 » */
        long: `${french(date, { weekday: "long" })} ${number} ${monthYear}`,
      };
    };
    return { day, month: french(monday, { month: "long" }) };
  }
}
