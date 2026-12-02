'use client';

import { fmtMiles, milesFrom, timeAgo } from '@data/queries';
import type { Rating } from '@data/types';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useRef } from 'react';

import { HalalPanel, StandardBanner } from '@/components/Halal';
import { usePrefs } from '@/lib/prefs';
import { Icon } from '@/components/Icon';
import { PlateArt } from '@/components/PlateArt';
import { Avatar, ButtonLink, Divider, EmptyScore, Score, dot, href, priceLabel } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useBack } from '@/lib/back';

function RestaurantPage() {
  const id = useSearchParams().get('id') ?? '';
  const router = useRouter();
  const goBack = useBack();
  const { restaurant, stats, ratings, isFriend, me, wantToTry, toggleWant } = useStore();
  const place = restaurant(id);
  const st = stats(id);
  const saved = (wantToTry[me.id] ?? []).includes(id);
  const { check, answered } = usePrefs();

  const { mine, friends, community } = useMemo(() => {
    const all = ratings.filter((r) => r.restaurantId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return { mine: all.find((r) => r.userId === me.id), friends: all.filter((r) => isFriend(r.userId)), community: all.filter((r) => r.userId !== me.id && !isFriend(r.userId)) };
  }, [ratings, id, isFriend, me.id]);

  // The "You" score animates in only when it changes while you're here (after rating).
  const firstMine = useRef(mine?.score);
  const changed = firstMine.current !== mine?.score;

  useEffect(() => {
    if (place) document.title = `${place.name} · Sufra`;
  }, [place]);

  if (!place) return <p className="p-6 text-body">We couldn’t find that place.</p>;

  return (
    <div className="pb-28 lg:pb-12">
      <div className="relative">
        <PlateArt place={place} className="block aspect-[16/9] w-full lg:aspect-[2/1]" />
        <button type="button" onClick={() => goBack()} aria-label="Back" className="press absolute top-3 left-3 flex size-11 items-center justify-center rounded-full bg-paper hover:bg-card">
          <Icon name="chevronLeft" size={22} />
        </button>
      </div>

      <div className="px-5 pt-5 lg:px-6">
        <p className="eyebrow text-muted">{dot(place.cuisine, priceLabel(place.price), place.neighborhood)}</p>
        <h1 className="mt-1 font-display text-display font-semibold tracking-[-0.6px] text-balance">{place.name}</h1>
        <p className="mt-2 flex items-center gap-2 text-small text-ink-soft">
          <Icon name="pin" size={16} className="shrink-0 text-muted" />
          <span>
            {place.address} · {fmtMiles(milesFrom(place))} from campus
          </span>
        </p>

        {answered && (
          <div className="mt-4">
            <StandardBanner check={check(place)} />
          </div>
        )}

        {/* Scores: friends first, then everyone. */}
        <div className="mt-5 grid grid-cols-3 gap-3">
          <ScoreBlock label="Friends" value={st.friendAvg} sub={st.friendCount ? `${st.friendCount} ${st.friendCount === 1 ? 'rating' : 'ratings'}` : 'None yet'} />
          <ScoreBlock label="Everyone" value={st.count ? st.avg : undefined} sub={`${st.count} ${st.count === 1 ? 'rating' : 'ratings'}`} />
          <ScoreBlock label="You" value={mine?.score} animate={changed} sub={mine ? (/^\d/.test(timeAgo(mine.createdAt)) ? `${timeAgo(mine.createdAt)} ago` : timeAgo(mine.createdAt)) : 'Not yet'} />
        </div>

        {/* Actions: inline on laptop, a sticky bar on phones. */}
        <div className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-paper px-4 pt-3 pb-[max(12px,env(safe-area-inset-bottom))] lg:static lg:mt-5 lg:border-0 lg:p-0">
          <div className="mx-auto flex max-w-[560px] gap-3 lg:max-w-none">
            <button
              type="button"
              onClick={() => toggleWant(id)}
              aria-pressed={saved}
              aria-label={saved ? 'Saved to want to try' : 'Save to want to try'}
              className="press flex size-12 shrink-0 items-center justify-center rounded-md border border-line-strong bg-card hover:border-ink-soft"
            >
              <span key={String(saved)} className={saved ? 'animate-pop' : undefined}>
                <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} className={saved ? 'text-maroon' : undefined} />
              </span>
            </button>
            <ButtonLink kind="secondary" href={href.rate(id)} className="flex-1">
              {mine ? 'Rate again' : 'Rate'}
            </ButtonLink>
            <ButtonLink href={`/order/?id=${encodeURIComponent(id)}`} className="flex-1">
              Order
            </ButtonLink>
          </div>
        </div>

        <h2 className="mt-8 mb-3 font-display text-title font-semibold">How it’s halal</h2>
        <HalalPanel halal={place.halal} />

        {place.dishes.length > 0 && (
          <p className="mt-3 text-small text-ink-soft">
            Known for <span className="font-semibold text-ink">{place.dishes.slice(0, 4).join(', ')}</span>
          </p>
        )}
      </div>

      <Section title="Friends who’ve been" ratings={friends} empty="None of your friends have rated this yet. Be the first." />
      <Section title="From the community" ratings={community} empty="No community reviews yet." />
      <p className="mt-6 px-5 text-caption text-muted lg:px-6">Ratings and reviews in this build are demo content, not real customer reviews.</p>
    </div>
  );
}

function ScoreBlock({ label, value, sub, animate }: { label: string; value?: number; sub: string; animate?: boolean }) {
  return (
    <div className="flex flex-col items-center rounded-lg border border-line bg-card py-3">
      <span key={String(value)} className={animate ? 'animate-rise' : undefined}>
        {value != null ? <Score value={value} /> : <EmptyScore />}
      </span>
      <span className="mt-2 text-small font-semibold">{label}</span>
      <span className="text-caption font-medium text-muted">{sub}</span>
    </div>
  );
}

function Section({ title, ratings, empty }: { title: string; ratings: Rating[]; empty: string }) {
  const { user } = useStore();
  return (
    <section className="mt-8">
      <h2 className="mb-2 px-5 font-display text-title font-semibold lg:px-6">{title}</h2>
      {ratings.length === 0 ? (
        <p className="px-5 text-small text-ink-soft lg:px-6">{empty}</p>
      ) : (
        ratings.map((r, i) => {
          const u = user(r.userId);
          if (!u) return null;
          return (
            <div key={r.id}>
              {i > 0 && <Divider inset={64} />}
              <Link href={href.post(r.id)} className="press flex gap-3 px-5 py-3 hover:bg-sunken/60 lg:px-6">
                <Avatar user={u} size={32} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center">
                    <span className="flex-1 text-body font-semibold">{u.name}</span>
                    <span className="font-display text-body font-bold text-maroon">{r.score.toFixed(1)}</span>
                  </div>
                  {r.review ? <p className="mt-1 font-display text-heading font-medium italic">“{r.review}”</p> : null}
                  <p className="mt-1 text-caption font-medium text-muted">
                    {r.dish ? `${r.dish} · ` : ''}
                    {timeAgo(r.createdAt)}
                  </p>
                </div>
              </Link>
            </div>
          );
        })
      )}
    </section>
  );
}

export default function Page() {
  return (
    <Suspense>
      <RestaurantPage />
    </Suspense>
  );
}
