'use client';

import { fmtMiles } from '@data/queries';
import type { Recap } from '@data/recap';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useCallback, useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';

import { Icon } from '@/components/Icon';
import { PlateArt } from '@/components/PlateArt';
import { Avatar, Button, Score, cx } from '@/components/ui';
import { useMyRecap } from '@/lib/recap';
import { useBack } from '@/lib/back';

const CARD_MS = 6000;

/** Each card's ground, text colour and softer text colour (all 4.5:1 or better). */
const G = {
  maroon: { bg: 'bg-maroon', fg: 'text-paper', soft: 'text-maroon-tint', bar: 'bg-paper', track: 'bg-paper/30' },
  paper: { bg: 'bg-paper', fg: 'text-ink', soft: 'text-ink-soft', bar: 'bg-ink', track: 'bg-ink/15' },
  ochre: { bg: 'bg-ochre-tint', fg: 'text-ink', soft: 'text-ochre-deep', bar: 'bg-ink', track: 'bg-ink/15' },
  olive: { bg: 'bg-olive', fg: 'text-paper', soft: 'text-olive-tint', bar: 'bg-paper', track: 'bg-paper/30' },
  blush: { bg: 'bg-maroon-tint', fg: 'text-ink', soft: 'text-maroon-deep', bar: 'bg-ink', track: 'bg-ink/15' },
  ink: { bg: 'bg-ink', fg: 'text-paper', soft: 'text-line-strong', bar: 'bg-paper', track: 'bg-paper/30' },
} as const;
type Ground = (typeof G)[keyof typeof G];
type Card = { g: Ground; body: (g: Ground) => ReactNode };

/** Supporting lines follow the headline by 80ms per step. */
const Follow = ({ children, step = 1 }: { children: ReactNode; step?: number }) => (
  <div className="animate-rise" style={{ animationDelay: `${80 * step}ms` } as CSSProperties}>
    {children}
  </div>
);

function RecapPage() {
  const recap = useMyRecap();
  const router = useRouter();
  const goBack = useBack();
  const start = Number(useSearchParams().get('card') ?? 0) || 0;
  const [i, setI] = useState(start);
  const [paused, setPaused] = useState(false);
  const cards = useMemo(() => (recap ? makeCards(recap, () => goBack()) : []), [recap, router, goBack]);
  const n = cards.length;
  const next = useCallback(() => setI((x) => Math.min(x + 1, n - 1)), [n]);
  const back = useCallback(() => setI((x) => Math.max(x - 1, 0)), []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === ' ') next();
      if (e.key === 'ArrowLeft') back();
      if (e.key === 'Escape') goBack();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, back, router, goBack]);

  if (!recap) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center p-6 text-center">
        <p className="font-display text-title font-semibold">Your recap shows up after a few ratings</p>
        <p className="mt-2 text-body text-ink-soft">Rate two or more places this month and we’ll put your month together.</p>
        <Link href="/" className="mt-5 text-body font-semibold text-maroon">
          Back to the feed
        </Link>
      </div>
    );
  }

  const card = cards[i];
  const g = card.g;
  const last = i === n - 1;

  return (
    <div className={cx('relative flex min-h-dvh flex-col px-5 pt-3 pb-6 lg:px-8 lg:pt-6', g.bg)}>
      <div className="flex gap-1" aria-hidden="true">
        {cards.map((_, k) => (
          <span key={k} className={cx('h-1 flex-1 overflow-hidden rounded-full', g.track)}>
            {k < i && <span className={cx('block h-full w-full', g.bar)} />}
            {k === i && (
              <span
                key={i}
                className={cx('block h-full w-full origin-left', g.bar)}
                style={{ animation: last ? 'none' : `fill ${CARD_MS}ms linear forwards`, animationPlayState: paused ? 'paused' : 'running', transform: last ? 'none' : undefined }}
                onAnimationEnd={next}
              />
            )}
          </span>
        ))}
      </div>

      <div className="mt-3 flex items-center">
        <p className={cx('eyebrow flex-1', g.soft)}>Sufra · {recap.monthName} recap</p>
        <button type="button" onClick={() => goBack()} aria-label="Close recap" className={cx('press -mr-2 flex size-11 items-center justify-center rounded-full', g.fg)}>
          <Icon name="close" size={24} />
        </button>
      </div>

      {/* Tap zones: left third goes back, the rest goes forward; holding pauses. */}
      <div
        className="relative flex flex-1 flex-col justify-center"
        onPointerDown={() => setPaused(true)}
        onPointerUp={() => setPaused(false)}
        onPointerLeave={() => setPaused(false)}
        onClick={(e) => {
          if ((e.target as HTMLElement).closest('a,button')) return;
          const r = e.currentTarget.getBoundingClientRect();
          if (e.clientX - r.left < r.width / 3) back();
          else next();
        }}
      >
        <div key={i} className="animate-rise">
          {card.body(g)}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button type="button" onClick={back} disabled={i === 0} className={cx('press h-11 rounded-md px-3 text-small font-semibold disabled:opacity-0', g.fg)}>
          Back
        </button>
        <p className={cx('text-caption font-medium', g.soft)}>
          {i + 1} of {n}
        </p>
        <button type="button" onClick={next} disabled={last} className={cx('press h-11 rounded-md px-3 text-small font-semibold disabled:opacity-0', g.fg)}>
          Next
        </button>
      </div>
    </div>
  );
}

const Big = ({ children, g }: { children: ReactNode; g: Ground }) => <p className={cx('font-display text-giant font-bold tracking-[-3px]', g.fg)}>{children}</p>;
const Head = ({ children, g }: { children: ReactNode; g: Ground }) => <h2 className={cx('font-display text-display font-semibold tracking-[-0.6px]', g.fg)}>{children}</h2>;
const Lead = ({ children, g }: { children: ReactNode; g: Ground }) => <p className={cx('font-display text-title font-semibold', g.soft)}>{children}</p>;
const Line = ({ children, g, className }: { children: ReactNode; g: Ground; className?: string }) => <p className={cx('mt-3 text-body', g.soft, className)}>{children}</p>;

function makeCards(r: Recap, done: () => void): Card[] {
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const cards: Card[] = [];

  cards.push({
    g: G.maroon,
    body: (g) => (
      <>
        <h1 className={cx('font-display text-poster font-bold tracking-[-1.5px]', g.fg)}>Your {r.monthName}, plated.</h1>
        <Follow>
          <Line g={g} className="mt-4">
            {plural(r.ratings.length, 'rating')}, {plural(r.places, 'spot')}, one month. Here’s how you ate.
          </Line>
        </Follow>
      </>
    ),
  });

  cards.push({
    g: G.paper,
    body: (g) => (
      <>
        <Lead g={g}>You ate at</Lead>
        <Big g={g}>{r.places}</Big>
        <Head g={g}>halal spots</Head>
        <Follow>
          <Line g={g}>
            {r.firsts === r.places ? 'Every single one was new to you.' : `${plural(r.firsts, 'was', 'were')} new to you.`}
            {r.certifiedShare > 0 ? ` ${Math.round(r.certifiedShare * 100)}% were certified halal.` : ''}
          </Line>
        </Follow>
      </>
    ),
  });

  cards.push({
    g: G.ochre,
    body: (g) => (
      <>
        <Lead g={g}>Your #1 this month</Lead>
        <div className="mt-3 overflow-hidden rounded-lg">
          <PlateArt place={r.top.place} className="block aspect-[2/1] w-full" />
        </div>
        <div className="mt-4 flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <Head g={g}>{r.top.place.name}</Head>
            <p className={cx('mt-1 text-small', g.soft)}>
              {r.top.place.cuisine} · {r.top.place.neighborhood}
            </p>
          </div>
          <Score value={r.top.rating.score} size="lg" />
        </div>
        {r.top.rating.review ? (
          <Follow>
            <p className={cx('mt-4 font-display text-heading font-medium italic', g.fg)}>“{r.top.rating.review}”</p>
          </Follow>
        ) : null}
      </>
    ),
  });

  const maxC = r.cuisines[0]?.count ?? 1;
  cards.push({
    g: G.olive,
    body: (g) => (
      <>
        <Head g={g}>{r.cuisines.length > 1 ? `${r.cuisines.length} cuisines, one month` : `All ${r.cuisines[0].name}, all month`}</Head>
        <ul className="mt-5 flex flex-col gap-3">
          {r.cuisines.slice(0, 5).map((c, k) => (
            <li key={c.name}>
              <Follow step={k + 1}>
                <div className="flex items-center gap-3">
                  <span className={cx('w-36 truncate text-body font-semibold', g.fg)}>{c.name}</span>
                  <span className="h-3 flex-1 rounded-full bg-paper/20">
                    <span className="block h-3 rounded-full bg-paper" style={{ width: `${(c.count / maxC) * 100}%` }} />
                  </span>
                  <span className={cx('w-4 text-right text-small font-semibold', g.fg)}>{c.count}</span>
                </div>
              </Follow>
            </li>
          ))}
        </ul>
        <Follow step={6}>
          <Line g={g} className="mt-5">
            Most of your month tasted like {r.cuisines[0].name}.
          </Line>
        </Follow>
      </>
    ),
  });

  if (r.dishes.length > 0) {
    cards.push({
      g: G.paper,
      body: (g) => (
        <>
          <Lead g={g}>On your plate</Lead>
          <ul className="mt-4 flex flex-wrap gap-2">
            {r.dishes.map((d, k) => (
              <li key={d}>
                <Follow step={k}>
                  <span className="block rounded-full border border-line-strong bg-card px-4 py-2 font-display text-title font-semibold">{d}</span>
                </Follow>
              </li>
            ))}
          </ul>
        </>
      ),
    });
  }

  cards.push({
    g: G.maroon,
    body: (g) => (
      <>
        <Lead g={g}>You went</Lead>
        <Big g={g}>{Math.round(r.miles)}</Big>
        <Head g={g}>miles for halal food</Head>
        <Follow>
          <Line g={g}>
            Round trips from campus. The farthest was {r.farthest.place.name}, {fmtMiles(r.farthest.miles)} away.
          </Line>
        </Follow>
      </>
    ),
  });

  if (r.twin) {
    const twin = r.twin;
    cards.push({
      g: G.blush,
      body: (g) => (
        <>
          <Avatar user={twin.user} size={72} />
          <div className="mt-4">
            <Head g={g}>{twin.user.name.split(' ')[0]} is your food twin</Head>
          </div>
          <Follow>
            <Line g={g}>
              You both went to {twin.shared.length === 1 ? twin.shared[0].name : `${twin.shared.length} of the same spots`}
              {twin.shared.length > 1 ? `: ${twin.shared.map((p) => p.name).join(', ')}.` : '.'}
            </Line>
          </Follow>
        </>
      ),
    });
  }

  cards.push({
    g: G.ink,
    body: (g) => (
      <>
        <Lead g={g}>This month you were</Lead>
        <p className={cx('mt-2 font-display text-poster font-bold tracking-[-1.5px]', g.fg)}>{r.persona.name}</p>
        <Follow>
          <Line g={g}>{r.persona.line}</Line>
        </Follow>
        <Follow step={2}>
          <Line g={g} className="mt-4">
            Your average: {r.avg.toFixed(1)}.{' '}
            {Math.abs(r.vsEveryone) < 0.1 ? 'Right in line with everyone else.' : `${Math.abs(r.vsEveryone).toFixed(1)} ${r.vsEveryone > 0 ? 'higher' : 'lower'} than everyone else on the same places.`}
          </Line>
        </Follow>
      </>
    ),
  });

  cards.push({ g: G.paper, body: (g) => <Summary r={r} g={g} done={done} /> });
  return cards;
}

function Summary({ r, g, done }: { r: Recap; g: Ground; done: () => void }) {
  const [note, setNote] = useState<string>();
  const text = [`My ${r.monthName} on Sufra`, `${r.places} halal spots · ${r.cuisines.length} cuisines · ${Math.round(r.miles)} miles`, `#1: ${r.top.place.name} (${r.top.rating.score.toFixed(1)})`, `I was ${r.persona.name}.`].join('\n');
  const share = async () => {
    try {
      if (navigator.share) {
        await navigator.share({ text });
        return;
      }
      await navigator.clipboard.writeText(text);
      setNote('Copied. Paste it anywhere.');
    } catch {
      setNote('Sharing isn’t available here. Screenshot this card instead.');
    }
  };
  const rows: [string, string][] = [
    ['Spots', String(r.places)],
    ['Cuisines', String(r.cuisines.length)],
    ['Miles', String(Math.round(r.miles))],
    ['Average', r.avg.toFixed(1)],
  ];
  return (
    <>
      <div className="rounded-lg border border-line bg-card p-5">
        <p className="eyebrow text-maroon">Sufra · {r.monthName}</p>
        <p className="mt-2 font-display text-display font-semibold">{r.persona.name}</p>
        <dl className="mt-4 grid grid-cols-4">
          {rows.map(([l, v]) => (
            <div key={l}>
              <dd className="font-display text-title font-bold">{v}</dd>
              <dt className="text-caption font-medium text-muted">{l}</dt>
            </div>
          ))}
        </dl>
        <div className="my-4 h-px bg-line" />
        <p className="text-caption font-medium text-muted">Your #1</p>
        <div className="mt-1 flex items-center gap-3">
          <p className="min-w-0 flex-1 truncate text-heading font-semibold">{r.top.place.name}</p>
          <Score value={r.top.rating.score} size="sm" />
        </div>
      </div>
      <Follow>
        <div className="mt-5 flex gap-3">
          <Button onClick={share} className="flex-1">
            Share
          </Button>
          <Button kind="secondary" onClick={done} className="flex-1">
            Done
          </Button>
        </div>
        {note ? <p className={cx('mt-3 text-center text-small', g.soft)}>{note}</p> : null}
      </Follow>
    </>
  );
}

export default function Page() {
  return (
    <Suspense>
      <RecapPage />
    </Suspense>
  );
}
