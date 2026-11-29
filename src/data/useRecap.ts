import { useMemo } from 'react';

import { buildRecap, recapMonth, type Recap } from './recap';
import { useStore } from './store';

/** The signed-in person's latest recap, or undefined if the month is too thin. */
export function useMyRecap(): Recap | undefined {
  const { ratings, me, restaurant, user, isFriend, users, orders } = useStore();
  return useMemo(() => {
    const mine = ratings.filter((r) => r.userId === me.id);
    const month = recapMonth(mine);
    if (!month) return undefined;
    return buildRecap({ meId: me.id, month, ratings, restaurant, user, friendIds: users.filter((u) => isFriend(u.id)).map((u) => u.id), orders });
  }, [ratings, me.id, restaurant, user, isFriend, users, orders]);
}

