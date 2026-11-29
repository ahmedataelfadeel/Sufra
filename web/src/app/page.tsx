'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { FeedCard } from '@/components/FeedCard';
import { Icon } from '@/components/Icon';
import { RecapBanner } from '@/components/RecapBanner';
import { AvatarStack, Photo, Score, Tabs, href } from '@/components/ui';
import { Wordmark } from '@/components/Wordmark';
import { recapSeason } from '@data/recap';
import { useBuzzing } from '@/lib/feed';
import { useStore } from '@/lib/store';

type Scope = 'friends' | 'everyone';

export default function Feed() {
  const { ratings, isFriend, me } = useStore();
  const [scope, setScope] = useState<Scope>('friends');
  const [bell, setBell] = useState(false);
  const buzzing = useBuzzing();

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  return (
    <div>
      <header className="relative flex h-14 items-center px-5 pt-2 lg:h-auto lg:px-6 lg:pt-8">
        <Wordmark className="lg:hidden" />
        <h1 className="hidden text-[26px] leading-8 font-extrabold tracking-[-0.6px] lg:block">Feed</h1>
        <span className="flex-1" />
        <button
          type="button"
          onClick={() => setBell((v) => !v)}
          aria-label="Notifications"
          aria-expanded={bell}
          className="press -mr-2.5 flex size-11 items-center justify-center rounded-full text-ink hover:bg-sunken"
        >
          <Icon name="bell" size={22} />
        </button>
        {bell && (
          <p role="status" className="absolute top-full right-5 z-10 mt-1 w-56 animate-rise rounded-lg border border-line bg-white p-3 text-small text-ink-soft lg:right-6">
            You’re all caught up. Likes and comments on your posts will show here.
          </p>
        )}
      </header>

      {recapSeason() && <RecapBanner className="mx-5 mt-3 lg:mx-6 lg:mt-6 xl:hidden" />}

      {scope === 'friends' && buzzing.length > 0 && (
        <section className="mt-5 xl:hidden">
          <div className="flex items-center px-5 lg:px-6">
            <h2 className="section-title flex-1">Where friends ate this week</h2>
            <Link href="/friends/" className="-mr-2 flex min-h-11 items-center px-2 text-[15px] font-semibold text-maroon hover:underline">
              See all
            </Link>
          </div>
          <ul className="no-scrollbar mt-1 flex snap-x snap-mandatory scroll-px-5 gap-3 overflow-x-auto px-5 pb-1 lg:scroll-px-6 lg:px-6">
            {buzzing.map(({ place, friends, avg, photo }) => (
              <li key={place.id} className="w-[196px] shrink-0 snap-start">
                <Link href={href.place(place.id)} className="press group block">
                  <span className="relative block">
                    <Photo src={photo} alt={`Food at ${place.name}`} className="h-[132px] w-full" />
                    <Score value={avg} size="sm" className="absolute top-2 right-2" />
                  </span>
                  <span className="mt-2 block truncate text-[15px] leading-5 font-bold group-hover:underline">{place.name}</span>
                  <span className="block truncate text-[13px] leading-[18px] text-ink-soft">
                    {place.cuisine} · {place.neighborhood}
                  </span>
                  <span className="mt-1.5 flex items-center gap-1.5 text-[13px] text-ink-soft">
                    <AvatarStack users={friends} size={20} />
                    {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mt-5 flex border-b border-line px-5 lg:px-6">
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
            {i > 0 && <div className="mx-5 h-px bg-line lg:mx-6" />}
            <FeedCard rating={r} />
          </div>
        ))}
      </div>
    </div>
  );
}
