/** Pure helpers for the founders' console (/admin). */

export const PERIODS = [7, 30, 90] as const;
export type Period = (typeof PERIODS)[number];

/** `?jours=` from the URL, 30 by default or when invalid. */
export function parsePeriod(value: string | string[] | undefined): Period {
  const n = Number(Array.isArray(value) ? value[0] : value);
  return (PERIODS as readonly number[]).includes(n) ? (n as Period) : 30;
}

export type TrafficDay = {
  day: string;
  views: number;
  member_views: number;
  visitor_views: number;
  active_members: number;
};

export type TrafficSummary = {
  views: number;
  memberViews: number;
  visitorViews: number;
  /** Average of the daily active members over the period, one decimal. */
  averageDailyMembers: number;
  busiestDay: TrafficDay | null;
};

export function summarizeTraffic(days: readonly TrafficDay[]): TrafficSummary {
  let views = 0;
  let memberViews = 0;
  let visitorViews = 0;
  let members = 0;
  let busiestDay: TrafficDay | null = null;
  for (const d of days) {
    views += d.views;
    memberViews += d.member_views;
    visitorViews += d.visitor_views;
    members += d.active_members;
    if (d.views > 0 && (!busiestDay || d.views > busiestDay.views)) busiestDay = d;
  }
  return {
    views,
    memberViews,
    visitorViews,
    averageDailyMembers: days.length ? Math.round((members / days.length) * 10) / 10 : 0,
    busiestDay,
  };
}

export type PageCount = { path: string; views: number };

/** Pages of one member, most viewed first (ties: alphabetical). */
export function countPages(views: readonly { path: string }[]): PageCount[] {
  const counts = new Map<string, number>();
  for (const v of views) counts.set(v.path, (counts.get(v.path) ?? 0) + 1);
  return [...counts]
    .map(([path, n]) => ({ path, views: n }))
    .sort((a, b) => b.views - a.views || a.path.localeCompare(b.path));
}

export type ActivityAccount = { last_seen_at: string | null; last_sign_in_at: string | null };

/** Most recent sign of life: a page view or a sign-in. */
export function lastActivity(a: ActivityAccount): string | null {
  const times = [a.last_seen_at, a.last_sign_in_at].filter((t): t is string => !!t);
  if (!times.length) return null;
  return times.reduce((latest, t) => (Date.parse(t) > Date.parse(latest) ? t : latest));
}

export type MemberRow = ActivityAccount & {
  created_at: string;
  total_xp: number;
  total_study_seconds: number;
  completed_sessions: number;
};

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Totals for the overview: active and new accounts over the last 7 days, XP and study time ever. */
export function summarizeMembers(rows: readonly MemberRow[], now: Date) {
  const t = now.getTime();
  let activeWeek = 0;
  let newWeek = 0;
  let totalXp = 0;
  let studySeconds = 0;
  let completedSessions = 0;
  for (const r of rows) {
    const last = lastActivity(r);
    if (last && t - Date.parse(last) <= WEEK) activeWeek++;
    if (t - Date.parse(r.created_at) <= WEEK) newWeek++;
    totalXp += r.total_xp;
    studySeconds += r.total_study_seconds;
    completedSessions += r.completed_sessions;
  }
  return { activeWeek, newWeek, totalXp, studySeconds, completedSessions };
}

/** "2 h 05", "45 min", "0 min". */
export function formatStudyTime(seconds: number): string {
  const minutes = Math.max(0, Math.floor(seconds / 60));
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, "0")}`;
}

const XP_REASONS: Record<string, string> = {
  session_completed: "séance terminée",
  streak_bonus: "bonus de série",
  challenge: "défi",
  adjustment: "ajustement",
};

export function xpReasonLabel(reason: string | null): string {
  return (reason && XP_REASONS[reason]) ?? reason ?? "—";
}
