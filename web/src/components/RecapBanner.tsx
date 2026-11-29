'use client';

import Link from 'next/link';

import { useMyRecap } from '@/lib/recap';
import { Icon } from './Icon';
import { cx } from './ui';

export function RecapBanner({ className }: { className?: string }) {
  const recap = useMyRecap();
  if (!recap) return null;
  return (
    <Link href="/recap/" className={cx('press flex items-center gap-3 rounded-lg bg-maroon p-4 text-paper hover:bg-maroon-deep', className)}>
      <span className="flex-1">
        <span className="eyebrow block text-maroon-tint">Your {recap.monthName} recap</span>
        <span className="mt-1 block text-heading font-semibold">
          {recap.places} spots, {recap.cuisines.length} {recap.cuisines.length === 1 ? 'cuisine' : 'cuisines'}. See how you ate.
        </span>
      </span>
      <Icon name="chevronRight" size={20} />
    </Link>
  );
}
