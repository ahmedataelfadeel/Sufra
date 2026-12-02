import { useMemo } from 'react';

import { useHere } from './location';
import { CAMPUS, milesFrom, useStore } from './store';
import type { Restaurant } from './types';
import { usePrefs } from './usePrefs';

export type Guide = { key: string; title: string; places: Restaurant[]; been: number };

/**
 * Halal guides built from real places near you (no hand-picked or invented lists):
 * the closest spots, certified spots, and the two cuisines most common around you.
 */
export function useGuides(): Guide[] {
  const { restaurants, ratings, me } = useStore();
  const { visible, answered } = usePrefs();
  const here = useHere();
  return useMemo(() => {
    const from = here.coords ?? CAMPUS;
    const near = restaurants
      .filter((r) => !answered || visible(r))
      .map((r) => ({ r, d: milesFrom(r, from) }))
      .sort((a, b) => a.d - b.d);
    const mine = new Set(ratings.filter((x) => x.userId === me.id).map((x) => x.restaurantId));
    const make = (key: string, title: string, places: Restaurant[]): Guide => ({ key, title, places, been: places.filter((p) => mine.has(p.id)).length });
    const out: Guide[] = [];
    out.push(make('closest', 'The 10 closest halal spots', near.slice(0, 10).map((x) => x.r)));
    const cert = near.filter((x) => x.r.halal.path === 'certified' && x.d < 30).slice(0, 10).map((x) => x.r);
    if (cert.length >= 3) out.push(make('certified', 'Certified halal nearby', cert));
    const pool = near.slice(0, 60);
    const counts = new Map<string, number>();
    for (const { r } of pool) counts.set(r.cuisine, (counts.get(r.cuisine) ?? 0) + 1);
    const top = [...counts.entries()].filter(([c, n]) => n >= 3 && c !== 'Halal').sort((a, b) => b[1] - a[1]).slice(0, 2);
    for (const [c] of top) out.push(make(`cuisine:${c}`, `${c} near you`, pool.filter((x) => x.r.cuisine === c).slice(0, 10).map((x) => x.r)));
    return out;
  }, [restaurants, ratings, me.id, here.coords, answered, visible]);
}
