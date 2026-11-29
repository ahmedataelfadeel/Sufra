'use client';

import Link from 'next/link';

import { useBuzzing } from '@/lib/feed';
import { useStore } from '@/lib/store';
import { RecapBanner } from './RecapBanner';
import { AvatarStack, Score, href } from './ui';

/** Desktop right rail: things worth a glance from any screen. */
export function Rail() {
  const buzzing = useBuzzing(5);
  const { wantToTry, me, restaurant } = useStore();
  const want = (wantToTry[me.id] ?? []).map((id) => restaurant(id)).filter((p) => !!p).slice(0, 5);

  return (
    <div className="flex flex-col gap-8">
      <RecapBanner />
      {buzzing.length > 0 && (
        <section>
          <h2 className="section-title text-ink">Where friends ate this week</h2>
          <ul className="mt-3 flex flex-col">
            {buzzing.map(({ place, friends, avg }) => (
              <li key={place.id}>
                <Link href={href.place(place.id)} className="press -mx-2 flex items-center gap-3 rounded-md px-2 py-2 hover:bg-sunken">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-semibold">{place.name}</span>
                    <span className="mt-1 flex items-center gap-2 text-caption font-medium text-muted">
                      <AvatarStack users={friends} size={16} />
                      {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
                    </span>
                  </span>
                  <Score value={avg} size="sm" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {want.length > 0 && (
        <section>
          <h2 className="section-title text-ink">Want to try</h2>
          <ul className="mt-3 flex flex-col">
            {want.map((p) => (
              <li key={p!.id}>
                <Link href={href.place(p!.id)} className="press -mx-2 block rounded-md px-2 py-2 hover:bg-sunken">
                  <span className="block truncate text-body font-semibold">{p!.name}</span>
                  <span className="block truncate text-caption font-medium text-muted">
                    {p!.cuisine} · {p!.neighborhood}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
