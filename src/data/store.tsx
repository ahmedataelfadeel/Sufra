import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

import * as seed from './seed';
import type { OrderRecord } from './recap';
import type { HalalPrefs, PlaceList, Rating, Restaurant, User } from './types';

/**
 * Local-first store. The demo runs entirely on-device from the seed data, and
 * persists whatever you add. `src/lib/supabase.ts` + `supabase/schema.sql`
 * mirror this shape for when the backend is switched on.
 */

type State = {
  ratings: Rating[];
  follows: Record<string, string[]>;
  /** Lists you made, and lists friends shared with you. */
  lists?: PlaceList[];
  /** Edits you made to your own profile. */
  profile?: { name?: string; bio?: string; city?: string };
  /** Your friend requests: people who asked you, and people you asked. */
  requests: { incoming: string[]; outgoing: string[] };
  wantToTry: Record<string, string[]>;
  /** Your halal standard from the first-open questionnaire; null until answered. */
  prefs: HalalPrefs | null;
  /** Demo orders placed in Sufra (used for money spent in the recap). */
  orders: OrderRecord[];
  /** Places you opened from search, newest first. */
  recents?: string[];
  /** People you dismissed from "Suggested for you". */
  hiddenSuggestions?: string[];
  /** Your goal for spots tried this year. */
  goal?: { year: number; target: number };
};

const KEY = 'sufra:v5'; // v5: seeded reviews removed
const initial: State = { ratings: seed.ratings, follows: seed.follows, requests: seed.requests, wantToTry: seed.wantToTry, prefs: null, orders: [] };

export * from './queries';
import { type PlaceStats } from './queries';

type Ctx = State & {
  me: User & { city?: string };
  users: User[];
  restaurants: Restaurant[];
  ready: boolean;
  user: (id: string) => User;
  restaurant: (id: string) => Restaurant;
  isFriend: (id: string) => boolean;
  /** Everyone who is friends with this person (friendship is mutual). */
  friendsOf: (id: string) => string[];
  /** 'friend' | 'incoming' (they asked you) | 'outgoing' (you asked) | 'none' */
  relation: (id: string) => 'friend' | 'incoming' | 'outgoing' | 'none' | 'me';
  stats: (restaurantId: string) => PlaceStats;
  rate: (input: { restaurantId: string; score: number; review?: string; dish?: string; photoUri?: string }) => Rating;
  toggleLike: (ratingId: string) => void;
  comment: (ratingId: string, body: string) => void;
  requestFriend: (userId: string) => void;
  cancelRequest: (userId: string) => void;
  acceptRequest: (userId: string) => void;
  declineRequest: (userId: string) => void;
  removeFriend: (userId: string) => void;
  toggleWant: (restaurantId: string) => void;
  setPrefs: (prefs: HalalPrefs) => void;
  setProfile: (p: { name?: string; bio?: string; city?: string }) => void;
  createList: (l: { name: string; description?: string; privacy: 'private' | 'shared'; collaborators: string[] }) => string;
  toggleInList: (listId: string, restaurantId: string) => void;
  addOrder: (order: OrderRecord) => void;
  addRecent: (restaurantId: string) => void;
  removeRecent: (restaurantId: string) => void;
  hideSuggestion: (userId: string) => void;
  setGoal: (target: number) => void;
  reset: () => void;
};

const StoreContext = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setState({ ...initial, ...JSON.parse(raw) });
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    if (ready) AsyncStorage.setItem(KEY, JSON.stringify(state)).catch(() => {});
  }, [state, ready]);

  const userMap = useMemo(() => new Map(seed.users.map((u) => [u.id, u])), []);
  const placeMap = useMemo(() => new Map(seed.restaurants.map((r) => [r.id, r])), []);
  const friendsOf = useCallback(
    (id: string) => {
      const out = new Set(state.follows[id] ?? []);
      for (const [k, xs] of Object.entries(state.follows)) if (xs.includes(id)) out.add(k);
      out.delete(id);
      return [...out];
    },
    [state.follows],
  );
  const myFollows = useMemo(() => friendsOf(seed.ME), [friendsOf]);
  const requests = state.requests ?? seed.requests;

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
    me: { ...userMap.get(seed.ME)!, ...(state.profile ?? {}) } as User & { city?: string },
    users: seed.users,
    restaurants: seed.restaurants,
    user: (id) => (id === seed.ME ? { ...userMap.get(id)!, ...(state.profile ?? {}) } : userMap.get(id)!),
    restaurant: (id) => placeMap.get(id)!,
    isFriend: (id) => myFollows.includes(id),
    friendsOf,
    relation: (id) => (id === seed.ME ? 'me' : myFollows.includes(id) ? 'friend' : requests.incoming.includes(id) ? 'incoming' : requests.outgoing.includes(id) ? 'outgoing' : 'none'),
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
      const prev = state.ratings.find((r) => r.userId === seed.ME && r.restaurantId === input.restaurantId);
      rating.visits = (prev?.visits ?? 0) + 1;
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
    requestFriend: (userId) =>
      setState((s) => {
        const r = s.requests ?? seed.requests;
        // If they already asked you, asking back makes you friends.
        if (r.incoming.includes(userId)) return befriend(s, userId);
        return r.outgoing.includes(userId) ? s : { ...s, requests: { ...r, outgoing: [...r.outgoing, userId] } };
      }),
    cancelRequest: (userId) => setState((s) => { const r = s.requests ?? seed.requests; return { ...s, requests: { ...r, outgoing: r.outgoing.filter((x) => x !== userId) } }; }),
    acceptRequest: (userId) => setState((s) => befriend(s, userId)),
    declineRequest: (userId) => setState((s) => { const r = s.requests ?? seed.requests; return { ...s, requests: { ...r, incoming: r.incoming.filter((x) => x !== userId) } }; }),
    removeFriend: (userId) =>
      setState((s) => ({
        ...s,
        follows: Object.fromEntries(
          Object.entries(s.follows).map(([k, xs]) => [k, k === seed.ME ? xs.filter((x) => x !== userId) : k === userId ? xs.filter((x) => x !== seed.ME) : xs]),
        ),
      })),
    toggleWant: (restaurantId) =>
      setState((s) => {
        const mine = s.wantToTry[seed.ME] ?? [];
        return {
          ...s,
          wantToTry: { ...s.wantToTry, [seed.ME]: mine.includes(restaurantId) ? mine.filter((r) => r !== restaurantId) : [restaurantId, ...mine] },
        };
      }),
    setPrefs: (prefs) => setState((s) => ({ ...s, prefs })),
    createList: (l) => {
      const id = `l_${Date.now()}`;
      // Only friends can be collaborators, and a private list never has any.
      const collaborators = l.privacy === 'shared' ? l.collaborators.filter((c) => myFollows.includes(c)) : [];
      setState((s) => ({ ...s, lists: [...(s.lists ?? []), { id, ownerId: seed.ME, name: l.name, description: l.description, privacy: l.privacy, collaborators, placeIds: [], createdAt: new Date().toISOString() }] }));
      return id;
    },
    toggleInList: (listId, restaurantId) =>
      setState((s) => ({
        ...s,
        lists: (s.lists ?? []).map((l) => (l.id !== listId ? l : { ...l, placeIds: l.placeIds.includes(restaurantId) ? l.placeIds.filter((x) => x !== restaurantId) : [...l.placeIds, restaurantId] })),
      })),
    setProfile: (p) => setState((s) => ({ ...s, profile: { ...(s.profile ?? {}), ...p } })),
    addOrder: (order) => setState((s) => ({ ...s, orders: [...(s.orders ?? []), order] })),
    addRecent: (id) => setState((s) => ({ ...s, recents: [id, ...(s.recents ?? []).filter((x) => x !== id)].slice(0, 8) })),
    removeRecent: (id) => setState((s) => ({ ...s, recents: (s.recents ?? []).filter((x) => x !== id) })),
    hideSuggestion: (id) => setState((s) => ({ ...s, hiddenSuggestions: [...(s.hiddenSuggestions ?? []), id] })),
    setGoal: (target) => setState((s) => ({ ...s, goal: { year: new Date().getFullYear(), target } })),
    reset: () => setState(initial),
  };

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

/** Make you and this person friends, and clear any request between you. */
function befriend(s: State, userId: string): State {
  const r = s.requests ?? seed.requests;
  const mine = s.follows[seed.ME] ?? [];
  return {
    ...s,
    follows: { ...s.follows, [seed.ME]: mine.includes(userId) ? mine : [...mine, userId] },
    requests: { incoming: r.incoming.filter((x) => x !== userId), outgoing: r.outgoing.filter((x) => x !== userId) },
  };
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside <StoreProvider>');
  return ctx;
}

