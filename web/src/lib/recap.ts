'use client';

import { buildRecap, recapMonth, type Recap } from '@data/recap';
import { useMemo } from 'react';

import { useStore } from './store';

/** The signed-in person's latest recap, or undefined if the month is too thin. */
export function useMyRecap(): Recap | undefined {
  const { ratings, me, restaurant, user, friendIds } = useStore();
  return useMemo(() => {
    const month = recapMonth(ratings.filter((r) => r.userId === me.id));
    if (!month) return undefined;
    return buildRecap({ meId: me.id, month, ratings, restaurant: (id) => restaurant(id)!, user: (id) => user(id)!, friendIds });
  }, [ratings, me.id, restaurant, user, friendIds]);
}
