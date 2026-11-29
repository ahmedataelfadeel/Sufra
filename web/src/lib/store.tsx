'use client';

import * as seed from '@data/seed';
import { placeStats, type PlaceStats } from '@data/queries';
import type { HalalPrefs, Rating, Restaurant, User } from '@data/types';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

/**
 * Local-first store, same shape as the phone app's (src/data/store.tsx). Demo data comes from
 * the shared seed; anything you add is kept in this browser.
 */

type State = {
  ratings: Rating[];
  follows: Record<string, string[]>;
  wantToTry: Record<string, string[]>;
  /** Your halal standard from the questionnaire; null until you've answered it. */
  prefs: HalalPrefs | null;
};

const KEY = 'sufra-web:v1';
const initial: State = { ratings: seed.ratings, follows: seed.follows, wantToTry: seed.wantToTry, prefs: null };

type Ctx = State & {
  me: User;
  users: User[];
  restaurants: Restaurant[];
  user: (id: string) => User | undefined;
  restaurant: (id: string) => Restaurant | undefined;
  isFriend: (id: string) => boolean;
  friendIds: string[];
  stats: (restaurantId: string) => PlaceStats;
  rate: (input: { restaurantId: string; score: number; review?: string; dish?: string; photoUri?: string }) => Rating;
  toggleLike: (ratingId: string) => void;
  comment: (ratingId: string, body: string) => void;
  toggleFollow: (userId: string) => void;
  toggleWant: (restaurantId: string) => void;
  setPrefs: (prefs: HalalPrefs) => void;
  reset: () => void;
};

const StoreContext = createContext<Ctx | null>(null);

const userMap = new Map(seed.users.map((u) => [u.id, u]));
const placeMap = new Map(seed.restaurants.map((r) => [r.id, r]));

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) setState({ ...initial, ...JSON.parse(raw) });
    } catch {}
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {}
  }, [state, loaded]);

  const friendIds = useMemo(() => state.follows[seed.ME] ?? [], [state.follows]);
  const stats = useCallback((id: string) => placeStats(state.ratings, id, friendIds), [state.ratings, friendIds]);

  const value = useMemo<Ctx>(
    () => ({
      ...state,
      me: userMap.get(seed.ME)!,
      users: seed.users,
      restaurants: seed.restaurants,
      user: (id) => userMap.get(id),
      restaurant: (id) => placeMap.get(id),
      isFriend: (id) => friendIds.includes(id),
      friendIds,
      stats,
      rate: (input) => {
        const rating: Rating = { id: `rt_${Date.now()}`, userId: seed.ME, createdAt: new Date().toISOString(), likes: [], comments: [], ...input };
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
          ratings: s.ratings.map((r) => (r.id !== ratingId ? r : { ...r, likes: r.likes.includes(seed.ME) ? r.likes.filter((u) => u !== seed.ME) : [...r.likes, seed.ME] })),
        })),
      comment: (ratingId, body) =>
        setState((s) => ({
          ...s,
          ratings: s.ratings.map((r) =>
            r.id !== ratingId ? r : { ...r, comments: [...r.comments, { id: `c_${Date.now()}`, userId: seed.ME, body, createdAt: new Date().toISOString() }] },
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
          return { ...s, wantToTry: { ...s.wantToTry, [seed.ME]: mine.includes(restaurantId) ? mine.filter((r) => r !== restaurantId) : [restaurantId, ...mine] } };
        }),
      setPrefs: (prefs) => setState((s) => ({ ...s, prefs })),
      reset: () => setState(initial),
    }),
    [state, friendIds, stats],
  );

  // Demo data uses relative times and the browser's saved state, so render on the client only.
  if (!loaded) return <div className="min-h-dvh bg-paper" />;
  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}
