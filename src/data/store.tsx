import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import * as seed from './seed';
import type { HalalFilter, Rating, Restaurant, User } from './types';

/**
 * Local-first store. The demo runs entirely on-device from the seed data, and
 * persists whatever you add. `src/lib/supabase.ts` + `supabase/schema.sql`
 * mirror this shape for when the backend is switched on.
 */

type State = {
  ratings: Rating[];
  follows: Record<string, string[]>;
  wantToTry: Record<string, string[]>;
};

const KEY = 'sufra:v3';
const initial: State = { ratings: seed.ratings, follows: seed.follows, wantToTry: seed.wantToTry };

// The demo pins "you" to the middle of campus so distances read sensibly.
export const CAMPUS = { lat: 34.0224, lng: -118.2851 };

/** Places to browse from in Explore. Sufra covers certified spots nationwide. */
export const ANCHORS = [
  { key: 'usc', label: 'USC', lat: CAMPUS.lat, lng: CAMPUS.lng },
  { key: 'chi', label: 'Chicago', lat: 41.8781, lng: -87.6298 },
  { key: 'nyc', label: 'New York', lat: 40.7128, lng: -74.006 },
  { key: 'dfw', label: 'Dallas', lat: 32.9483, lng: -96.7299 },
  { key: 'sf', label: 'Bay Area', lat: 37.5485, lng: -121.9886 },
  { key: 'det', label: 'Detroit', lat: 42.4734, lng: -83.2219 },
  { key: 'dc', label: 'DC area', lat: 38.9072, lng: -77.0369 },
] as const;
export type Anchor = (typeof ANCHORS)[number];

export const fmtMiles = (mi: number) => (mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi).toLocaleString('en-US')} mi`);

export function milesFrom(a: { lat: number; lng: number }, b = CAMPUS) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type PlaceStats = { avg: number; count: number; friendAvg?: number; friendCount: number; friendIds: string[] };

type Ctx = State & {
  me: User;
  users: User[];
  restaurants: Restaurant[];
  ready: boolean;
  user: (id: string) => User;
  restaurant: (id: string) => Restaurant;
  isFriend: (id: string) => boolean;
  stats: (restaurantId: string) => PlaceStats;
  rate: (input: { restaurantId: string; score: number; review?: string; dish?: string; photoUri?: string }) => Rating;
  toggleLike: (ratingId: string) => void;
  comment: (ratingId: string, body: string) => void;
  toggleFollow: (userId: string) => void;
  toggleWant: (restaurantId: string) => void;
  reset: () => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState(JSON.parse(raw));
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const userMap = useMemo(() => new Map(seed.users.map((u) => [u.id, u])), []);
  const placeMap = useMemo(() => new Map(seed.restaurants.map((r) => [r.id, r])), []);
  const myFollows = state.follows[seed.ME] ?? [];

  const stats = useCallback(
    (restaurantId: string): PlaceStats => {
      const all = state.ratings.filter((r) => r.restaurantId === restaurantId);
      const friends = all.filter((r) => myFollows.includes(r.userId));
      const mean = (xs: Rating[]) => (xs.length ? xs.reduce((s, r) => s + r.score, 0) / xs.length : 0);
      return {
        avg: mean(all),
        count: all.length,
        friendAvg: friends.length ? mean(friends) : undefined,
        friendCount: friends.length,
        friendIds: [...new Set(friends.map((r) => r.userId))],
      };
    },
    [state.ratings, myFollows],
  );

  const value: Ctx = {
    ...state,
    ready,
    me: userMap.get(seed.ME)!,
    users: seed.users,
    restaurants: seed.restaurants,
    user: (id) => userMap.get(id)!,
    restaurant: (id) => placeMap.get(id)!,
    isFriend: (id) => myFollows.includes(id),
    stats,
    rate: (input) => {
      const rating: Rating = {
        id: `rt_${Date.now()}`,
        userId: seed.ME,
        createdAt: new Date().toISOString(),
        likes: [],
        comments: [],
        ...input,
      };
      setState((s) => ({
        ...s,
        // One rating per place per person: re-rating replaces the old one.
        ratings: [rating, ...s.ratings.filter((r) => !(r.userId === seed.ME && r.restaurantId === input.restaurantId))],
        wantToTry: { ...s.wantToTry, [seed.ME]: (s.wantToTry[seed.ME] ?? []).filter((id) => id !== input.restaurantId) },
      }));
      return rating;
    },
    toggleLike: (ratingId) =>
      setState((s) => ({
        ...s,
        ratings: s.ratings.map((r) =>
          r.id !== ratingId ? r : { ...r, likes: r.likes.includes(seed.ME) ? r.likes.filter((u) => u !== seed.ME) : [...r.likes, seed.ME] },
        ),
      })),
    comment: (ratingId, body) =>
      setState((s) => ({
        ...s,
        ratings: s.ratings.map((r) =>
          r.id !== ratingId
            ? r
            : { ...r, comments: [...r.comments, { id: `c_${Date.now()}`, userId: seed.ME, body, createdAt: new Date().toISOString() }] },
        ),
      })),
    toggleFollow: (userId) =>
      setState((s) => {
        const mine = s.follows[seed.ME] ?? [];
        return { ...s, follows: { ...s.follows, [seed.ME]: mine.includes(userId) ? mine.filter((u) => u !== userId) : [...mine, userId] } };
      }),
    toggleWant: (restaurantId) =>
      setState((s) => {
        const mine = s.wantToTry[seed.ME] ?? [];
        return {
          ...s,
          wantToTry: { ...s.wantToTry, [seed.ME]: mine.includes(restaurantId) ? mine.filter((r) => r !== restaurantId) : [restaurantId, ...mine] },
        };
      }),
    reset: () => setState(initial),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

// ── Queries ────────────────────────────────────────────────────────────────

// Filters only match facts we've confirmed: an unknown never passes a filter.
export function matchesFilters(r: Restaurant, filters: Set<HalalFilter>) {
  const h = r.halal;
  if (filters.has('zabiha') && h.zabiha !== true) return false;
  if (filters.has('nonZabiha') && h.zabiha !== false) return false;
  if (filters.has('hand') && h.slaughter !== 'hand') return false;
  if (filters.has('machine') && h.slaughter !== 'machine') return false;
  if (filters.has('noAlcohol') && h.servesAlcohol !== false) return false;
  if (filters.has('noPork') && h.servesPork !== false) return false;
  return true;
}

/** Search by dish, cuisine or name. Nobody needs to type "halal". */
export function matchesQuery(r: Restaurant, q: string) {
  const needle = q.trim().toLowerCase().replace(/\bhalal\b/g, '').trim();
  if (!needle) return true;
  return [r.name, r.cuisine, r.neighborhood, ...r.dishes].some((s) => s.toLowerCase().includes(needle));
}

/** Which dish matched, so results can say "birria" under the name. */
export function matchedDish(r: Restaurant, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return undefined;
  return r.dishes.find((d) => d.toLowerCase().includes(needle));
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function monthLabel(isoMonth: string) {
  const [y, m] = isoMonth.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}
