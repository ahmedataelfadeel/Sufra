import type { Rating } from './types';

const TZ = 'America/Los_Angeles';

export type Period = 'month' | 'all';

/** "2026-12" for a date, in the app's time zone. */
export function monthKey(d: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: TZ, year: 'numeric', month: '2-digit' }).formatToParts(d);
  const y = parts.find((p) => p.type === 'year')?.value;
  const m = parts.find((p) => p.type === 'month')?.value;
  return `${y}-${m}`;
}
export const monthName = (d: Date) => new Intl.DateTimeFormat('en-US', { timeZone: TZ, month: 'long', year: 'numeric' }).format(d);

export type Standing = { userId: string; spots: number; rank: number; lastAt: string };

/**
 * Distinct restaurants each person reviewed in the period. Competition ranking
 * (1, 2, 2, 4); ties keep a stable order: most recent review first, then name.
 */
export function standings(ratings: Rating[], people: string[], period: Period, now: Date, nameOf: (id: string) => string): Standing[] {
  const key = monthKey(now);
  const rows = people.map((userId) => {
    const mine = ratings.filter((r) => r.userId === userId && (period === 'all' || monthKey(new Date(r.createdAt)) === key));
    const lastAt = mine.reduce((a, r) => (r.createdAt > a ? r.createdAt : a), '');
    return { userId, spots: new Set(mine.map((r) => r.restaurantId)).size, lastAt, rank: 0 };
  });
  rows.sort((a, b) => b.spots - a.spots || b.lastAt.localeCompare(a.lastAt) || nameOf(a.userId).localeCompare(nameOf(b.userId)));
  rows.forEach((r, i) => (r.rank = i > 0 && rows[i - 1].spots === r.spots ? rows[i - 1].rank : i + 1));
  return rows;
}

