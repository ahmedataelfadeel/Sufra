import { useMemo } from 'react';

import { useStore } from './store';

/** Places several friends (or, with everyone, anyone) rated in the last `days`, most friends first. */
export function useBuzzing(limit = 6, days = 7, everyone = false) {
  const { ratings, isFriend, restaurant, user } = useStore();
  return useMemo(() => {
    const since = Date.now() - days * 864e5;
    const by = new Map<string, { ids: Set<string>; sum: number; n: number; photo?: string }>();
    for (const r of ratings) {
      if ((!everyone && !isFriend(r.userId)) || new Date(r.createdAt).getTime() < since) continue;
      const e = by.get(r.restaurantId) ?? { ids: new Set(), sum: 0, n: 0 };
      e.ids.add(r.userId);
      e.sum += r.score;
      e.n++;
      e.photo ??= r.photoUri;
      by.set(r.restaurantId, e);
    }
    return [...by.entries()]
      .map(([id, e]) => ({ place: restaurant(id), friends: [...e.ids].map(user), avg: e.sum / e.n, photo: e.photo }))
      .filter((x) => x.place)
      .sort((a, b) => b.friends.length - a.friends.length || b.avg - a.avg)
      .slice(0, limit);
  }, [ratings, isFriend, restaurant, user, limit, days, everyone]);
}
