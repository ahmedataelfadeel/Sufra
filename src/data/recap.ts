// Monthly recap: a look back at one person's month on Sufra, told as a few story cards.
// Everything here is derived from ratings already in the store. Nothing is invented.

import type { Rating, Restaurant, User } from './types';
import { CAMPUS, milesFrom, rankOf, tasteMatch } from './queries';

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
  /** Every Sufra spot is halal; `certified` is how many of this month's spots have a named certifier. */
  halal: { spots: number; certified: number };
  me: User;
  /** Everyone else's average score at the same places, when anyone else rated them. */
  othersAvg?: number;
  /** The friend whose scores line up best with yours on the places you both rated. */
  seat?: { user: User; match: number };
  /** Per-plate facts, keyed by rating id. */
  plates: Record<string, { rank?: { rank: number; total: number }; visits?: number; with: User[] }>;
  /**
   * Money spent on food this month. Orders placed in Sufra count at their real total;
   * every other visit is estimated from the spot's price range.
   */
  spend: {
    total: number;
    ordered: number;
    estimated: number;
    visits: number;
    perVisit: number;
    /** Receipt lines: estimated visits grouped by price range. */
    lines: { tier: 1 | 2 | 3 | 'unknown'; count: number; each: number; subtotal: number }[];
    /** Visits to $$$ spots. */
    splurges: number;
  };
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

  // Eating type: cuisine variety against going back to places you already knew.
  const repeats = mine.filter((r) => before.has(r.restaurantId) || (r.visits ?? 1) > 1).length;
  const variety = cuisines.length / places.length;
  const topShare = cuisines[0].count / places.length;
  const persona =
    repeats / mine.length >= 0.5
      ? { name: 'The Regular', line: `${repeats} of your ${mine.length} plates came from spots you’d been to before.` }
      : variety >= 0.7
        ? { name: 'The Explorer', line: `${cuisines.length} cuisines across ${places.length} spots. You rarely ate the same thing twice.` }
        : topShare >= 0.5
          ? { name: 'The Loyalist', line: `${cuisines[0].count} of your ${places.length} spots were ${cuisines[0].name}.` }
          : { name: 'The Mixer', line: `${cuisines.length} cuisines, with ${cuisines[0].name} on top.` };

  const others = ratings.filter((o) => o.userId !== meId && placeIds.includes(o.restaurantId));
  const othersAvg = others.length ? others.reduce((s, o) => s + o.score, 0) / others.length : undefined;

  // Taste match, using only this month's plates on your side.
  let seat: Recap['seat'];
  const scoped = [...mine, ...ratings.filter((o) => o.userId !== meId)];
  for (const fid of friendIds) {
    const m = tasteMatch(scoped, meId, fid);
    if (m != null && m > (seat?.match ?? -1)) seat = { user: user(fid), match: m };
  }

  const plates: Recap['plates'] = {};
  for (const r of mine) plates[r.id] = { rank: rankOf(ratings, meId, r.restaurantId), visits: r.visits, with: (r.withIds ?? []).map(user) };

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
    halal: { spots: places.length, certified: places.filter((p) => p.halal.path === 'certified').length },
    me: user(meId),
    othersAvg,
    seat,
    plates,
    spend: (() => {
      const monthOrders = orders.filter((o) => monthKey(o.createdAt) === month);
      const ordered = monthOrders.reduce((t, o) => t + o.total, 0);
      const orderedAt = new Set(monthOrders.map((o) => o.restaurantId));
      // One visit per rating this month (its visit count isn't month-scoped), minus places paid for through Sufra.
      const estimatedVisits = mine.filter((r) => !orderedAt.has(r.restaurantId));
      const tierOf = (r: Rating) => restaurant(r.restaurantId).price ?? ('unknown' as const);
      const lines = ([1, 2, 3, 'unknown'] as const)
        .map((tier) => {
          const count = estimatedVisits.filter((r) => tierOf(r) === tier).length;
          return { tier, count, each: SPEND_PER_VISIT[tier], subtotal: count * SPEND_PER_VISIT[tier] };
        })
        .filter((l) => l.count > 0);
      const estimated = lines.reduce((t, l) => t + l.subtotal, 0);
      const visits = mine.length;
      const total = Math.round(ordered + estimated);
      const splurges = mine.filter((r) => tierOf(r) === 3).length;
      return { total, ordered: Math.round(ordered * 100) / 100, estimated, visits, perVisit: visits ? Math.round(total / visits) : 0, lines, splurges };
    })(),
  };
}
