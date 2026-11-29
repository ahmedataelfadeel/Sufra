'use client';

import { timeAgo } from '@data/queries';
import type { Rating } from '@data/types';
import Link from 'next/link';

import { useStore } from '@/lib/store';
import { HalalTags } from './Halal';
import { Icon } from './Icon';
import { PlateArt } from './PlateArt';
import { Avatar, Score, href } from './ui';

export function FeedCard({ rating, showArt }: { rating: Rating; showArt?: boolean }) {
  const { user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  if (!u || !place) return null;
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;

  return (
    <article className="flex gap-3 px-5 pt-4 pb-3 lg:px-6">
      <Link href={href.user(u.id)} className="press h-fit rounded-full" aria-label={u.name}>
        <Avatar user={u} size={36} />
      </Link>
      <div className="min-w-0 flex-1">
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-body">
              <Link href={href.user(u.id)} className="font-semibold hover:underline">
                {isMe ? 'You' : u.name.split(' ')[0]}
              </Link>
              <span className="text-ink-soft"> rated </span>
              <Link href={href.place(place.id)} className="font-semibold hover:underline">
                {place.name}
              </Link>
            </p>
            <p className="mt-1 text-caption font-medium text-muted">
              {place.cuisine} · {place.neighborhood}
            </p>
          </div>
          <Link href={href.place(place.id)} className="press rounded-full" aria-label={`Open ${place.name}`}>
            <Score value={rating.score} />
          </Link>
        </div>

        {rating.review ? <p className="mt-2 text-body">{rating.review}</p> : null}
        {rating.dish ? (
          <p className="mt-1 text-small text-ink-soft">
            <span className="font-semibold">Ordered </span>
            {rating.dish}
          </p>
        ) : null}

        {rating.photoUri ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={rating.photoUri} alt={`${rating.dish ?? 'Food'} at ${place.name}`} className="mt-3 aspect-[4/3] w-full rounded-md bg-sunken object-cover" />
        ) : showArt ? (
          <Link href={href.place(place.id)} className="press mt-3 block overflow-hidden rounded-md" aria-label={`Open ${place.name}`}>
            <PlateArt place={place} className="block aspect-[2/1] w-full" />
          </Link>
        ) : null}

        <div className="mt-3">
          <HalalTags halal={place.halal} max={3} />
        </div>

        <div className="mt-2 flex items-center gap-4 text-ink-soft">
          <button type="button" onClick={() => toggleLike(rating.id)} aria-pressed={liked} aria-label="Like" className="press -ml-2 flex min-h-11 items-center gap-1 rounded-md px-2 hover:text-ink">
            <span key={String(liked)} className={liked ? 'animate-pop' : undefined}>
              <Icon name={liked ? 'heartFill' : 'heart'} size={20} className={liked ? 'text-maroon' : undefined} />
            </span>
            {rating.likes.length > 0 && <span className={liked ? 'text-caption font-medium text-maroon' : 'text-caption font-medium'}>{rating.likes.length}</span>}
          </button>
          <Link href={href.post(rating.id)} aria-label="Comments" className="press flex min-h-11 items-center gap-1 rounded-md px-2 hover:text-ink">
            <Icon name="comment" size={20} />
            {rating.comments.length > 0 && <span className="text-caption font-medium">{rating.comments.length}</span>}
          </Link>
          {!isMe && (
            <button type="button" onClick={() => toggleWant(place.id)} aria-pressed={saved} aria-label="Want to try" className="press flex min-h-11 items-center rounded-md px-2 hover:text-ink">
              <span key={String(saved)} className={saved ? 'animate-pop' : undefined}>
                <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} className={saved ? 'text-maroon' : undefined} />
              </span>
            </button>
          )}
          <span className="flex-1" />
          <time dateTime={rating.createdAt} className="text-caption font-medium text-muted" suppressHydrationWarning>
            {timeAgo(rating.createdAt)}
          </time>
        </div>
      </div>
    </article>
  );
}
