'use client';

import { rankOf, tasteMatch, timeAgo } from '@data/queries';
import type { Rating } from '@data/types';
import Link from 'next/link';

import { useStore } from '@/lib/store';
import { HalalTags } from './Halal';
import { Icon } from './Icon';
import { Avatar, Photo, Score, href } from './ui';

/**
 * One post: who ranked where, where it sits in their list and how close their taste is to
 * yours, then the review, the dish, and the photo (or an empty photo slot).
 */
export function FeedCard({ rating }: { rating: Rating; showArt?: boolean }) {
  const { ratings, user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  if (!u || !place) return null;
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;
  const rank = rankOf(ratings, u.id, place.id);
  const match = isMe ? undefined : tasteMatch(ratings, me.id, u.id);
  const ago = timeAgo(rating.createdAt);
  const meta = [
    rank && `#${rank.rank} of ${isMe ? 'your' : 'their'} ${rank.total} ${rank.total === 1 ? 'spot' : 'spots'}`,
    match != null && `${match}% taste match`,
    /^\d/.test(ago) ? `${ago} ago` : ago,
  ].filter(Boolean);

  return (
    <article className="px-5 py-5 lg:px-6">
      <div className="flex items-start gap-3">
        <Link href={href.user(u.id)} className="press flex size-11 shrink-0 items-center justify-center rounded-full" aria-label={u.name}>
          <Avatar user={u} size={40} />
        </Link>
        <div className="min-w-0 flex-1 pt-0.5">
          <p className="text-[15px] leading-5">
            <Link href={href.user(u.id)} className="font-bold hover:underline">
              {isMe ? 'You' : u.name.split(' ')[0]}
            </Link>
            <span className="text-ink-soft"> ranked </span>
            <Link href={href.place(place.id)} className="font-bold hover:underline">
              {place.name}
            </Link>
          </p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-soft">
            <time dateTime={rating.createdAt} suppressHydrationWarning>
              {meta.join(' · ')}
            </time>
          </p>
        </div>
        <Link href={href.place(place.id)} className="press -m-0.5 rounded-full p-0.5" aria-label={`Open ${place.name}`}>
          <Score value={rating.score} solid />
        </Link>
      </div>

      {rating.review ? <p className="mt-3 text-[15px] leading-[22px]">{rating.review}</p> : null}

      {rating.dish || place.halal ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {rating.dish ? <span className="inline-flex h-7 items-center rounded-full bg-sunken px-3 text-[13px] font-medium text-ink">{rating.dish[0].toUpperCase() + rating.dish.slice(1)}</span> : null}
          <HalalTags halal={place.halal} max={2} />
        </div>
      ) : null}

      <Link href={href.place(place.id)} className="press mt-3 block rounded-lg" aria-label={`Open ${place.name}`}>
        <Photo src={rating.photoUri} alt={`${rating.dish ?? 'Food'} at ${place.name}`} className="aspect-[3/2] w-full lg:aspect-[2/1]" />
      </Link>

      <div className="mt-1 -mb-2 flex items-center text-ink-soft">
        <button type="button" onClick={() => toggleLike(rating.id)} aria-pressed={liked} aria-label="Like" className="press -ml-2.5 flex min-h-11 min-w-11 items-center gap-1 rounded-md px-2.5 hover:text-ink">
          <span key={String(liked)} className={liked ? 'animate-pop' : undefined}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={20} className={liked ? 'text-ink' : undefined} />
          </span>
          {rating.likes.length > 0 && <span className="text-[13px] font-medium tabular-nums">{rating.likes.length}</span>}
        </button>
        <Link href={href.post(rating.id)} aria-label="Comments" className="press flex min-h-11 min-w-11 items-center gap-1 rounded-md px-2.5 hover:text-ink">
          <Icon name="comment" size={20} />
          {rating.comments.length > 0 && <span className="text-[13px] font-medium tabular-nums">{rating.comments.length}</span>}
        </Link>
        {!isMe && (
          <button type="button" onClick={() => toggleWant(place.id)} aria-pressed={saved} aria-label="Want to try" className="press flex min-h-11 min-w-11 items-center rounded-md px-2.5 hover:text-ink">
            <span key={String(saved)} className={saved ? 'animate-pop' : undefined}>
              <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} className={saved ? 'text-ink' : undefined} />
            </span>
          </button>
        )}
      </div>
    </article>
  );
}
