/**
 * How long a publication stays in the feed (D-125, Revio convention): each post shows for 24 hours after it was
 * published, then leaves the feed to make room for the new ones. The post itself is not deleted (the XP, the stats and
 * the forest do not depend on it); it is only no longer shown.
 */
export const FEED_TTL_HOURS = 24;

const HOUR_MS = 3_600_000;

/** The oldest moment a post may have been published at to still show in the feed, as an ISO timestamp. */
export function feedSince(now: Date): string {
  return new Date(now.getTime() - FEED_TTL_HOURS * HOUR_MS).toISOString();
}

/** Whether a post published at `createdAt` still shows in the feed at `now`. */
export function isInFeed(createdAt: string, now: Date): boolean {
  const t = Date.parse(createdAt);
  return Number.isFinite(t) && t > now.getTime() - FEED_TTL_HOURS * HOUR_MS;
}
