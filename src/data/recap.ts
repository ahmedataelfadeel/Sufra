// Monthly recap: a look back at one person's month on Sufra, told as a few story cards.
// Everything here is derived from ratings already in the store. Nothing is invented.

import type { Rating, Restaurant, User } from './types';
import { CAMPUS, milesFrom } from './queries';

export type Recap = {
  /** "2026-11" */
  month: string;
  /** "November" */
  monthName: string;
  ratings: Rating[];
  places: number;
  /** Places rated this month that the person had never rated before. */
  firsts: number;
  top: { rating: Rating; place: Restaurant };
  cuisines: { name: string; count: number }[];
  dishes: string[];
  /** Round trips from campus, added up. */
  miles: number;
  farthest: { place: Restaurant; miles: number };
  /** Friend who rated the most of the same places this month. */
  twin?: { user: User; shared: Restaurant[] };
  /** Your average minus everyone else's average on the same places. */
  vsEveryone: number;
  avg: number;
  persona: { name: string; line: string };
  /** Share of places this month with a named certifier. */
  certifiedShare: number;
  /**
   * Money spent on food this month. Orders placed in Sufra count at their real total;
   * every other visit is estimated from the spot's price range.
   */
  spend: { total: number; ordered: number; estimated: number; visits: number; perVisit: number };
};

/** Typical spend per person for one visit, by price range ($, $$, $$$). Unknown ranges use the middle. */
export const SPEND_PER_VISIT = { 1: 12, 2: 22, 3: 40, unknown: 18 } as const;

export type OrderRecord = { restaurantId: string; total: number; createdAt: string };

const monthKey = (iso: string) => iso.slice(0, 7);

export function monthName(key: string) {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long' });
}

/**
 * Which month to recap. In the first week of a month, last month (it just ended). Otherwise the
 * month with the most of your ratings over the last 45 days, so a demo always has something.
 */
export function recapMonth(mine: Rating[], now = new Date()): string | undefined {
  const day = now.getDate();
  const last = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastKey = `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}`;
  const counts = new Map<string, number>();
  const cutoff = now.getTime() - 45 * 864e5;
  for (const r of mine) if (new Date(r.createdAt).getTime() >= cutoff) counts.set(monthKey(r.createdAt), (counts.get(monthKey(r.createdAt)) ?? 0) + 1);
  if (day <= 7 && (counts.get(lastKey) ?? 0) >= 2) return lastKey;
  const best = [...counts.entries()].sort((a, b) => b[1] - a[1] || b[0].localeCompare(a[0]))[0];
  return best && best[1] >= 2 ? best[0] : undefined;
}

/** Show the feed banner in the last 4 days of a month and the first 7 of the next. */
export function recapSeason(now = new Date()) {
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  return now.getDate() <= 7 || now.getDate() > daysInMonth - 4;
}

export function buildRecap(opts: {
  meId: string;
  month: string;
  ratings: Rating[];
  restaurant: (id: string) => Restaurant;
  user: (id: string) => User;
  friendIds: string[];
  orders?: OrderRecord[];
}): Recap | undefined {
  const { meId, month, ratings, restaurant, user, friendIds, orders = [] } = opts;
  const mineAll = ratings.filter((r) => r.userId === meId);
  const mine = mineAll.filter((r) => monthKey(r.createdAt) === month).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  if (mine.length < 2) return undefined;

  const placeIds = [...new Set(mine.map((r) => r.restaurantId))];
  const places = placeIds.map(restaurant);
  const before = new Set(mineAll.filter((r) => monthKey(r.createdAt) < month).map((r) => r.restaurantId));

  const topRating = [...mine].sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt))[0];

  const byCuisine = new Map<string, number>();
  for (const p of places) byCuisine.set(p.cuisine, (byCuisine.get(p.cuisine) ?? 0) + 1);
  const cuisines = [...byCuisine.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));

  const dishes = [...new Set(mine.map((r) => r.dish).filter((d): d is string => !!d))];

  const trips = places.map((p) => ({ place: p, miles: milesFrom(p, CAMPUS) }));
  const miles = trips.reduce((s, t) => s + t.miles * 2, 0);
  const farthest = [...trips].sort((a, b) => b.miles - a.miles)[0];

  let twin: Recap['twin'];
  for (const fid of friendIds) {
    const theirs = new Set(ratings.filter((r) => r.userId === fid).map((r) => r.restaurantId));
    const shared = placeIds.filter((id) => theirs.has(id));
    if (shared.length > (twin?.shared.length ?? 0)) twin = { user: user(fid), shared: shared.map(restaurant) };
  }

  const avg = mine.reduce((s, r) => s + r.score, 0) / mine.length;
  const diffs = mine
    .map((r) => {
      const others = ratings.filter((o) => o.restaurantId === r.restaurantId && o.userId !== meId);
      return others.length ? r.score - others.reduce((s, o) => s + o.score, 0) / others.length : undefined;
    })
    .filter((d): d is number => d != null);
  const vsEveryone = diffs.length ? diffs.reduce((s, d) => s + d, 0) / diffs.length : 0;

  const persona =
    cuisines.length >= 4
      ? { name: 'The Explorer', line: `${cuisines.length} cuisines in one month. You don’t have a usual, you have a route.` }
      : farthest.miles >= 8
        ? { name: 'The Road Tripper', line: 'Distance is not a factor when the food is right.' }
        : vsEveryone <= -0.25
          ? { name: 'The Critic', line: 'You score tougher than everyone else. A 5 from you means something.' }
          : avg >= 4.5
            ? { name: 'The Hype Man', line: 'Everywhere you go is the best spot. Your friends trust you anyway.' }
            : { name: 'The Regular', line: 'You know what you like and you go back for it.' };

  return {
    month,
    monthName: monthName(month),
    ratings: mine,
    places: places.length,
    firsts: placeIds.filter((id) => !before.has(id)).length,
    top: { rating: topRating, place: restaurant(topRating.restaurantId) },
    cuisines,
    dishes,
    miles,
    farthest,
    twin,
    vsEveryone,
    avg,
    persona,
    certifiedShare: places.filter((p) => p.halal.path === 'certified').length / places.length,
    spend: (() => {
      const monthOrders = orders.filter((o) => monthKey(o.createdAt) === month);
      const ordered = monthOrders.reduce((t, o) => t + o.total, 0);
      const orderedAt = new Set(monthOrders.map((o) => o.restaurantId));
      // One visit per rating this month (its visit count isn't month-scoped), minus places paid for through Sufra.
      const estimated = mine
        .filter((r) => !orderedAt.has(r.restaurantId))
        .reduce((t, r) => t + SPEND_PER_VISIT[restaurant(r.restaurantId).price ?? 'unknown'], 0);
      const visits = mine.length;
      const total = Math.round(ordered + estimated);
      return { total, ordered: Math.round(ordered * 100) / 100, estimated, visits, perVisit: visits ? Math.round(total / visits) : 0 };
    })(),
  };
}
