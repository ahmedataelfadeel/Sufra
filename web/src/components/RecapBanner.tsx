'use client';

import Link from 'next/link';

import { useMyRecap } from '@/lib/recap';
import { Icon } from './Icon';
import { cx, scoreTier } from './ui';

const fill = { great: 'bg-great', fine: 'bg-fine', low: 'bg-low' } as const;

/** Slim row that opens the monthly recap: one square per spot, coloured by your score. */
export function RecapBanner({ className }: { className?: string }) {
  const recap = useMyRecap();
  if (!recap) return null;
  // One square per place (your latest score there), up to nine.
  const latest = new Map<string, number>();
  for (const r of recap.ratings) latest.set(r.restaurantId, r.score);
  const squares = [...latest.values()].slice(0, 9);
  const n = recap.cuisines.length;
  return (
    <Link href="/recap/" className={cx('press flex min-h-16 items-center gap-3 rounded-lg border border-line p-3 hover:bg-sunken', className)}>
      <span className="grid size-10 shrink-0 grid-cols-3 gap-[3px]" aria-hidden="true">
        {Array.from({ length: 9 }, (_, i) => (
          <span key={i} className={cx('rounded-[2px]', squares[i] != null ? fill[scoreTier(squares[i])] : 'bg-sunken')} />
        ))}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-5 font-bold">Your {recap.monthName}</span>
        <span className="block truncate text-small text-ink-soft">
          {recap.places} spots · {n} {n === 1 ? 'cuisine' : 'cuisines'} · top pick {recap.top.place.name}
        </span>
      </span>
      <Icon name="chevronRight" size={20} className="text-ink-soft" />
    </Link>
  );
}
