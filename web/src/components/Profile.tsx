'use client';

import { useRouter } from 'next/navigation';
import { prefsSummary } from '@data/queries';
import Link from 'next/link';
import { useMemo } from 'react';

import { useStore } from '@/lib/store';
import { FeedCard } from './FeedCard';
import { Icon } from './Icon';
import { PlaceRow } from './PlaceRow';
import { RecapBanner } from './RecapBanner';
import { Avatar, Button, Divider } from './ui';
import { useBack } from '@/lib/back';

export function Profile({ userId, back }: { userId: string; back?: boolean }) {
  const router = useRouter();
  const goBack = useBack();
  const { user, ratings, follows, me, toggleFollow, restaurant, reset } = useStore();
  const u = user(userId);
  const isMe = userId === me.id;
  const following = (follows[me.id] ?? []).includes(userId);

  const theirs = useMemo(() => ratings.filter((r) => r.userId === userId), [ratings, userId]);
  const ranked = [...theirs].sort((a, b) => b.score - a.score);
  const recent = [...theirs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const followers = Object.entries(follows).filter(([, xs]) => xs.includes(userId)).length;
  const followingCount = (follows[userId] ?? []).length;
  const topCuisine = useMemo(() => {
    const c = new Map<string, number>();
    theirs.forEach((r) => {
      const k = restaurant(r.restaurantId)?.cuisine;
      if (k) c.set(k, (c.get(k) ?? 0) + 1);
    });
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [theirs, restaurant]);

  if (!u) return <p className="p-6 text-body">We couldn’t find that person.</p>;

  return (
    <div className="pb-8">
      {back && (
        <button type="button" onClick={() => goBack()} aria-label="Back" className="press ml-3 mt-3 flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="chevronLeft" size={26} />
        </button>
      )}
      <div className={back ? 'px-5 lg:px-6' : 'px-5 pt-6 lg:px-6 lg:pt-8'}>
        <div className="flex items-center gap-4">
          <Avatar user={u} size={72} />
          <div className="min-w-0">
            <h1 className="font-display text-title font-semibold">{u.name}</h1>
            <p className="text-small text-ink-soft">
              @{u.handle} · {u.school} {u.year ?? ''}
            </p>
          </div>
        </div>
        {u.bio ? <p className="mt-3 text-body">{u.bio}</p> : null}

        <dl className="mt-4 grid grid-cols-3 rounded-lg border border-line bg-card">
          {[
            { n: new Set(theirs.map((r) => r.restaurantId)).size, l: 'Been' },
            { n: followers, l: 'Followers' },
            { n: followingCount, l: 'Following' },
          ].map((s, i) => (
            <div key={s.l} className={i ? 'border-l border-line py-3 text-center' : 'py-3 text-center'}>
              <dd className="font-display text-title font-bold">{s.n}</dd>
              <dt className="text-caption font-medium text-muted">{s.l}</dt>
            </div>
          ))}
        </dl>

        {topCuisine ? (
          <p className="mt-3 text-small text-ink-soft">
            Eats the most <span className="font-semibold text-ink">{topCuisine}</span>
          </p>
        ) : null}

        {isMe && <RecapBanner className="mt-4" />}
        {isMe && <StandardCard />}
        {!isMe && (
          <Button kind={following ? 'secondary' : 'primary'} onClick={() => toggleFollow(userId)} className="mt-4 w-full">
            {following ? 'Following' : 'Follow'}
          </Button>
        )}
      </div>

      {ranked.length > 0 && (
        <section className="mt-6">
          <h2 className="eyebrow px-5 text-muted lg:px-6">{isMe ? 'Your top spots' : `${u.name.split(' ')[0]}’s top spots`}</h2>
          <ol className="mt-1">
            {ranked.slice(0, 5).map((r, i) => (
              <li key={r.id}>
                {i > 0 && <Divider inset={60} />}
                <PlaceRow place={restaurant(r.restaurantId)!} rank={i + 1} score={r.score} showFriends={false} />
              </li>
            ))}
          </ol>
        </section>
      )}

      {recent.length > 0 && (
        <section className="mt-6">
          <h2 className="eyebrow px-5 text-muted lg:px-6">Recent</h2>
          {recent.map((r, i) => (
            <div key={r.id}>
              {i > 0 && <Divider inset={68} />}
              <FeedCard rating={r} />
            </div>
          ))}
        </section>
      )}

      {isMe && (
        <div className="mx-5 mt-8 flex flex-col gap-2 border-t border-line pt-4 lg:mx-6">
          <p className="text-caption text-muted">Restaurants are real, with sourced halal info. People, ratings and reviews are demo content.</p>
          <button type="button" onClick={reset} className="-my-3 flex min-h-11 w-fit items-center text-caption font-semibold text-maroon hover:underline">
            Reset demo data
          </button>
        </div>
      )}
    </div>
  );
}

function StandardCard() {
  const { prefs } = useStore();
  return (
    <section className="mt-4 rounded-lg border border-line bg-card p-4">
      <div className="flex items-center gap-2">
        <Icon name="shield" size={18} className="text-maroon" />
        <h2 className="flex-1 text-body font-semibold">Your halal standard</h2>
        <Link href="/welcome/?edit=1" className="press -my-2 -mr-3 flex min-h-11 items-center rounded-md px-3 text-small font-semibold text-maroon hover:bg-maroon-tint">
          Edit
        </Link>
      </div>
      <p className="mt-1 text-small text-ink-soft">{prefs ? prefsSummary(prefs) : 'Not set yet. Places aren’t tailored to you.'}</p>
    </section>
  );
}
