'use client';

import { fmtMiles, milesFrom } from '@data/queries';
import type { Restaurant } from '@data/types';
import Link from 'next/link';

import { useStore } from '@/lib/store';
import { Avatar, AvatarStack, Score, cx, dot, href, priceLabel } from './ui';

/** A ranked row: position, name, the facts that matter, and the score on the right. */
export function PlaceRow({ place, rank, score, subtitle, showFriends = true }: { place: Restaurant; rank?: number; score?: number; subtitle?: string; showFriends?: boolean }) {
  const { stats, user } = useStore();
  const st = stats(place.id);
  const value = score ?? st.avg;
  const friends = st.friendIds.map((id) => user(id)!).filter(Boolean);

  return (
    <Link href={href.place(place.id)} className="press group flex items-center gap-3 px-5 py-4 hover:bg-sunken/60 lg:px-6">
      {rank != null && (
        <span className={cx('w-6 shrink-0 text-center font-display text-heading font-semibold tabular-nums', rank <= 3 ? 'text-maroon' : 'text-muted')}>{rank}</span>
      )}
      <div className="min-w-0 flex-1">
        <p className="truncate text-heading font-semibold group-hover:underline group-hover:decoration-line-strong group-hover:underline-offset-4">{place.name}</p>
        <p className="mt-1 truncate text-small text-ink-soft">{subtitle ?? dot(place.cuisine, fmtMiles(milesFrom(place)), priceLabel(place.price), place.neighborhood)}</p>
        {showFriends && friends.length > 0 && (
          <p className="mt-2 flex items-center gap-2 text-caption font-medium text-muted">
            {friends.length === 1 ? <Avatar user={friends[0]} size={20} /> : <AvatarStack users={friends} />}
            {friends.length === 1 ? `${friends[0].name.split(' ')[0]} has been` : `${friends.length} friends have been`}
          </p>
        )}
      </div>
      {value > 0 ? <Score value={value} size="md" /> : <span className="text-caption font-medium text-muted">New</span>}
    </Link>
  );
}
