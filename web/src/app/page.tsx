'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { FeedCard } from '@/components/FeedCard';
import { PlateArt } from '@/components/PlateArt';
import { RecapBanner } from '@/components/RecapBanner';
import { AvatarStack, Divider, Score, Tabs, href } from '@/components/ui';
import { recapSeason } from '@data/recap';
import { useBuzzing } from '@/lib/feed';
import { useStore } from '@/lib/store';

type Scope = 'friends' | 'everyone';

export default function Feed() {
  const { ratings, isFriend, me } = useStore();
  const [scope, setScope] = useState<Scope>('friends');
  const buzzing = useBuzzing();

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  return (
    <div>
      <header className="flex items-baseline gap-2 px-5 pt-6 lg:hidden">
        <span className="font-display text-display font-bold tracking-[-0.8px] text-maroon">Sufra</span>
        <span className="text-heading text-ochre" lang="ar">
          سفرة
        </span>
      </header>
      <h1 className="hidden px-6 pt-8 font-display text-display font-semibold tracking-[-0.6px] lg:block">Feed</h1>

      {recapSeason() && <RecapBanner className="mx-5 mt-4 lg:mx-6 lg:mt-8 xl:hidden" />}

      {scope === 'friends' && buzzing.length > 0 && (
        <section className="mt-4 lg:mt-8 xl:hidden">
          <h2 className="eyebrow px-5 text-muted lg:px-6">Your friends this week</h2>
          <ul className="no-scrollbar mt-2 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 lg:px-6">
            {buzzing.map(({ place, friends, avg }) => (
              <li key={place.id} className="w-[208px] shrink-0 snap-start">
                <Link href={href.place(place.id)} className="press block overflow-hidden rounded-lg border border-line bg-card hover:border-line-strong">
                  <PlateArt place={place} className="block h-24 w-full" />
                  <div className="p-3">
                    <div className="flex items-start gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-body font-semibold">{place.name}</p>
                        <p className="truncate text-caption font-medium text-muted">{place.cuisine}</p>
                      </div>
                      <Score value={avg} size="sm" />
                    </div>
                    <p className="mt-2 flex items-center gap-2 text-caption font-medium text-muted">
                      <AvatarStack users={friends} size={18} />
                      {friends.length} {friends.length === 1 ? 'friend went' : 'friends went'}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-4 border-b border-line px-5 lg:mt-6 lg:px-6">
        <Tabs
          value={scope}
          onChange={setScope}
          options={[
            { key: 'friends', label: 'Friends' },
            { key: 'everyone', label: 'Everyone' },
          ]}
        />
      </div>

      <div>
        {items.map((r, i) => (
          <div key={r.id}>
            {i > 0 && <Divider inset={68} />}
            <FeedCard rating={r} showArt={i % 3 === 0} />
          </div>
        ))}
      </div>
    </div>
  );
}
