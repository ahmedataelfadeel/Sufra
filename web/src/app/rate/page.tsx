'use client';

import { matchesQuery } from '@data/queries';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useMemo, useState } from 'react';

import { HalalTags } from '@/components/Halal';
import { Icon } from '@/components/Icon';
import { Button, Divider, Score, cx } from '@/components/ui';
import { useStore } from '@/lib/store';
import { useBack } from '@/lib/back';

const STEPS = [1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];

function verdict(s: number) {
  if (s >= 5) return 'Go now. Bring people.';
  if (s >= 4.5) return 'Really, really good';
  if (s >= 4) return 'Good, would go back';
  if (s >= 3) return 'Fine. It did the job';
  if (s >= 2) return 'Wouldn’t rush back';
  return 'Skip it';
}

const field = 'w-full rounded-md border border-line-strong bg-card px-3 text-body placeholder:text-muted focus:border-maroon focus:outline-none';

function RatePage() {
  const params = useSearchParams();
  const router = useRouter();
  const goBack = useBack();
  const { restaurants, restaurant, rate, ratings, me } = useStore();
  const [placeId, setPlaceId] = useState<string | undefined>(params.get('id') ?? undefined);
  const existing = placeId ? ratings.find((r) => r.userId === me.id && r.restaurantId === placeId) : undefined;
  const [q, setQ] = useState('');
  const [score, setScore] = useState<number | undefined>(existing?.score);
  const [dish, setDish] = useState(existing?.dish ?? '');
  const [review, setReview] = useState(existing?.review ?? '');
  const [photo, setPhoto] = useState<string | undefined>(existing?.photoUri);

  const matches = useMemo(() => restaurants.filter((r) => matchesQuery(r, q)).slice(0, 60), [restaurants, q]);
  const place = placeId ? restaurant(placeId) : undefined;

  const pick = (id: string) => {
    const ex = ratings.find((r) => r.userId === me.id && r.restaurantId === id);
    setPlaceId(id);
    setScore(ex?.score);
    setDish(ex?.dish ?? '');
    setReview(ex?.review ?? '');
    setPhoto(ex?.photoUri);
  };

  const onPhoto = (file?: File) => {
    if (!file) return;
    // Keep it small: photos live in this browser's storage for the demo.
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
      const c = document.createElement('canvas');
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      setPhoto(c.toDataURL('image/jpeg', 0.7));
      URL.revokeObjectURL(img.src);
    };
    img.src = URL.createObjectURL(file);
  };

  // A sheet: Escape closes it like the Close button, but never throws away an unsaved change.
  const dirty = score !== existing?.score || dish !== (existing?.dish ?? '') || review !== (existing?.review ?? '') || photo !== existing?.photoUri;
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dirty) goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [goBack, dirty]);

  const submit = () => {
    if (!placeId || score == null) return;
    rate({ restaurantId: placeId, score, dish: dish.trim() || undefined, review: review.trim() || undefined, photoUri: photo });
    goBack();
  };

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center border-b border-line px-3 py-2">
        <button type="button" onClick={() => goBack()} aria-label="Close" className="press flex size-11 items-center justify-center rounded-full hover:bg-sunken">
          <Icon name="close" size={22} />
        </button>
        <h1 className="flex-1 text-center text-heading font-semibold">{place ? (existing ? 'Update rating' : 'Rate') : 'Where did you eat?'}</h1>
        <span className="size-11" />
      </header>

      {!place ? (
        <div>
          <label className="mx-5 mt-4 flex h-11 items-center gap-2 rounded-md bg-sunken px-3 focus-within:ring-2 focus-within:ring-maroon/40 lg:mx-6">
            <Icon name="search" size={18} className="text-muted" />
            <span className="sr-only">Search restaurants</span>
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Restaurant, cuisine or dish" className="h-11 min-w-0 flex-1 bg-transparent text-body placeholder:text-muted focus:outline-none" />
          </label>
          {matches.length === 0 && (
            <p className="px-5 py-8 text-center text-small text-muted lg:px-6" role="status">
              No places match “{q.trim()}”. Try a cuisine or a dish.
            </p>
          )}
          <ul className="mt-2">
            {matches.map((r, i) => (
              <li key={r.id}>
                {i > 0 && <Divider inset={20} />}
                <button type="button" onClick={() => pick(r.id)} className="press flex w-full flex-col px-5 py-3 text-left hover:bg-sunken/60 lg:px-6">
                  <span className="text-heading font-semibold">{r.name}</span>
                  <span className="mt-1 text-small text-ink-soft">
                    {r.cuisine} · {r.neighborhood}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <>
          <div className="flex-1 px-5 pt-5 pb-32 lg:px-6">
            <h2 className="font-display text-title font-semibold">{place.name}</h2>
            <p className="mt-1 mb-3 text-small text-ink-soft">
              {place.cuisine} · {place.neighborhood}
            </p>
            <HalalTags halal={place.halal} />

            <div className="mt-8 flex flex-col items-center">
              <span key={score ?? 'none'} className="animate-pop">
                {score != null ? <Score value={score} size="lg" /> : <span className="block size-16 rounded-full border-[1.5px] border-dashed border-faint" />}
              </span>
              <p className={cx('mt-3 font-display text-heading font-medium italic', score != null ? 'text-ink' : 'text-muted')} aria-live="polite">
                {score != null ? verdict(score) : 'How was it?'}
              </p>
            </div>

            <div className="mt-4 flex overflow-hidden rounded-md border border-line-strong" role="radiogroup" aria-label="Score">
              {STEPS.map((s, i) => {
                const on = score != null && s <= score;
                const whole = Number.isInteger(s);
                return (
                  <button
                    key={s}
                    type="button"
                    role="radio"
                    aria-checked={score === s}
                    aria-label={`${s} out of 5`}
                    onClick={() => setScore(s)}
                    className={cx(
                      'h-11 flex-1 transition-colors duration-150 ease-out',
                      i > 0 && 'border-l',
                      on ? 'border-maroon-deep bg-maroon text-white' : 'border-line bg-card hover:bg-sunken',
                      whole ? 'text-small font-semibold' : 'text-caption',
                      !on && !whole && 'text-muted',
                    )}
                  >
                    {whole ? s : '½'}
                  </button>
                );
              })}
            </div>

            <label className="mt-8 block">
              <span className="eyebrow mb-2 block text-muted">What did you get?</span>
              <input value={dish} onChange={(e) => setDish(e.target.value)} maxLength={80} placeholder={place.dishes[0]} className={cx(field, 'h-11')} />
            </label>
            <label className="mt-4 block">
              <span className="eyebrow mb-2 block text-muted">Notes for your friends</span>
              <textarea value={review} onChange={(e) => setReview(e.target.value)} maxLength={500} rows={4} placeholder="What should they order? Anything to know before going?" className={cx(field, 'resize-none py-3')} />
            </label>

            <label className="press mt-4 block cursor-pointer rounded-md focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-maroon">
              <span className="sr-only">Add a photo</span>
              <input type="file" accept="image/*" className="sr-only" onChange={(e) => onPhoto(e.target.files?.[0])} />
              {photo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={photo} alt="Your photo" className="aspect-[4/3] w-full rounded-md object-cover" />
              ) : (
                <span className="flex h-20 items-center justify-center gap-2 rounded-md border border-dashed border-line-strong text-small font-semibold text-ink-soft hover:border-ink-soft">
                  <Icon name="camera" size={20} />
                  Add a photo
                </span>
              )}
            </label>
          </div>

          <div className="sticky bottom-0 border-t border-line bg-paper px-5 pt-4 pb-[max(16px,env(safe-area-inset-bottom))] lg:px-6">
            <Button onClick={submit} disabled={score == null} className="w-full">
              {score == null ? 'Pick a score' : existing ? 'Update' : 'Post to your friends'}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

export default function Page() {
  return (
    <Suspense>
      <RatePage />
    </Suspense>
  );
}
