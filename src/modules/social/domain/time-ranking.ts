/**
 * « Classement de la semaine au temps » (D-129): the friends ranked by the minutes of the sessions they shared over
 * the last 7 days. Only time, never grades or XP. Only the people who take part in the ranking (D-41 setting) appear.
 */
export const TIME_RANKING_DAYS = 7;

export type TimeRankingRow = { userId: string; minutes: number };
export type TimeRankingEntry<U> = { rank: number; user: U; minutes: number; isMe: boolean };

export function timeRankingSince(now: Date): string {
  return new Date(now.getTime() - TIME_RANKING_DAYS * 24 * 3600 * 1000).toISOString();
}

/**
 * Sums the minutes per person, keeps the participants (with 0 min if they shared nothing), ranks them: most minutes
 * first, equal minutes share a rank (1, 2, 2, 4), ties ordered by name.
 */
export function rankByTime<U extends { id: string; name: string }>(
  rows: readonly TimeRankingRow[],
  participants: readonly U[],
  meId: string,
): TimeRankingEntry<U>[] {
  const total = new Map<string, number>();
  for (const r of rows) total.set(r.userId, (total.get(r.userId) ?? 0) + Math.max(0, r.minutes));
  const sorted = participants
    .map((user) => ({ user, minutes: total.get(user.id) ?? 0 }))
    .sort((a, b) => b.minutes - a.minutes || a.user.name.localeCompare(b.user.name, "fr"));
  let rank = 0;
  return sorted.map((e, i) => {
    if (i === 0 || e.minutes !== sorted[i - 1]!.minutes) rank = i + 1;
    return { rank, user: e.user, minutes: e.minutes, isMe: e.user.id === meId };
  });
}
