'use client';

import { useRouter } from 'next/navigation';

import { Icon } from '@/components/Icon';
import { PlaceRow } from '@/components/PlaceRow';
import { Divider } from '@/components/ui';
import { useBuzzing } from '@/lib/feed';
import { useBack } from '@/lib/back';

/** "See all" from the feed: every place your friends rated this week. */
export default function FriendsThisWeek() {
  const router = useRouter();
  const goBack = useBack();
  const places = useBuzzing(100);
  return (
    <div>
      <header className="flex items-center gap-1 px-3 pt-2 lg:px-4 lg:pt-6">
        <button type="button" onClick={() => goBack()} aria-label="Back" className="press flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="chevronLeft" size={24} />
        </button>
        <h1 className="text-title font-extrabold tracking-[-0.3px]">Where friends ate this week</h1>
      </header>
      <ul className="mt-2">
        {places.map(({ place, friends }, i) => (
          <li key={place.id}>
            {i > 0 && <Divider inset={20} />}
            <PlaceRow place={place} subtitle={`${place.cuisine} · ${place.neighborhood} · ${friends.length} ${friends.length === 1 ? 'friend' : 'friends'}`} />
          </li>
        ))}
      </ul>
      {places.length === 0 && <p className="px-5 py-8 text-small text-ink-soft">None of your friends have rated a place this week.</p>}
    </div>
  );
}
