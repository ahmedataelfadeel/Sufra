'use client';

import type { User } from '@data/types';
import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export const priceLabel = (p?: 1 | 2 | 3) => (p ? '$'.repeat(p) : '');
/** Join non-empty parts with a middle dot. */
export const dot = (...parts: (string | false | undefined | null)[]) => parts.filter(Boolean).join(' · ');

export const href = {
  place: (id: string) => `/restaurant/?id=${encodeURIComponent(id)}`,
  user: (id: string) => `/user/?id=${encodeURIComponent(id)}`,
  post: (id: string) => `/post/?id=${encodeURIComponent(id)}`,
  rate: (id?: string) => (id ? `/rate/?id=${encodeURIComponent(id)}` : '/rate/'),
};

// ── Score badge: the number is the hero, like a grade on a paper ───────────

/** Tiers drive the badge colour: filled maroon 4.5+, outlined 3.8+, ochre ring 3+. */
function tone(score: number) {
  if (score >= 4.5) return 'bg-maroon text-white border-maroon';
  if (score >= 3.8) return 'bg-maroon-tint text-maroon border-maroon';
  if (score >= 3) return 'bg-ochre-tint text-ochre-deep border-ochre';
  return 'bg-sunken text-ink-soft border-line-strong';
}

const sizes = { sm: 'size-8 text-small', md: 'size-11 text-body', lg: 'size-16 text-title' } as const;

export function Score({ value, size = 'md', className }: { value: number; size?: keyof typeof sizes; className?: string }) {
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border-[1.5px] font-display font-bold tabular-nums', sizes[size], tone(value), className)}
      aria-label={`Score ${value.toFixed(1)} out of 5`}
    >
      {value.toFixed(1)}
    </span>
  );
}

export function EmptyScore() {
  return <span className="inline-flex size-11 items-center justify-center rounded-full border border-dashed border-faint text-caption text-muted">–</span>;
}

// ── People ─────────────────────────────────────────────────────────────────

export function Avatar({ user, size = 36, ring }: { user: User; size?: number; ring?: boolean }) {
  const initials = user.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, size < 28 ? 1 : 2)
    .join('');
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-ink/85', ring && 'ring-2 ring-paper')}
      style={{ width: size, height: size, backgroundColor: user.tint, fontSize: Math.round(size * 0.38) }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function AvatarStack({ users, size = 20 }: { users: User[]; size?: number }) {
  return (
    <span className="inline-flex">
      {users.slice(0, 3).map((u, i) => (
        <span key={u.id} style={{ marginLeft: i === 0 ? 0 : -size * 0.3 }}>
          <Avatar user={u} size={size} ring />
        </span>
      ))}
    </span>
  );
}

// ── Tags, chips, tabs ──────────────────────────────────────────────────────

const tagTones = {
  neutral: 'bg-sunken text-ink-soft',
  maroon: 'bg-maroon-tint text-maroon-deep',
  olive: 'bg-olive-tint text-olive',
  ochre: 'bg-ochre-tint text-ochre-deep',
} as const;

export function Tag({ children, tone: t = 'neutral' }: { children: ReactNode; tone?: keyof typeof tagTones }) {
  return <span className={cx('inline-flex rounded-sm px-2 py-1 text-caption font-medium', tagTones[t])}>{children}</span>;
}

export function Chip({ label, active, onClick }: { label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cx(
        'press h-9 shrink-0 rounded-full border px-3 text-small font-medium',
        active ? 'border-ink bg-ink text-paper' : 'border-line-strong bg-card text-ink hover:border-ink-soft',
      )}
    >
      {label}
    </button>
  );
}

export function Tabs<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="flex gap-5" role="tablist">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.key)}
            className={cx('border-b-2 py-2 text-body transition-colors duration-150 ease-out', on ? 'border-maroon font-semibold text-ink' : 'border-transparent font-medium text-muted hover:text-ink')}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

// ── Buttons ────────────────────────────────────────────────────────────────

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { kind?: 'primary' | 'secondary' };

export function Button({ kind = 'primary', className, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      {...rest}
      className={cx(
        'press inline-flex h-12 items-center justify-center gap-2 rounded-md px-4 text-body font-semibold disabled:opacity-40',
        kind === 'primary' ? 'bg-maroon text-white hover:bg-maroon-deep' : 'border border-line-strong bg-card text-ink hover:border-ink-soft',
        className,
      )}
    />
  );
}

export function ButtonLink({ kind = 'primary', className, href: to, children }: { kind?: 'primary' | 'secondary'; className?: string; href: string; children: ReactNode }) {
  return (
    <Link
      href={to}
      className={cx(
        'press inline-flex h-12 items-center justify-center gap-2 rounded-md px-4 text-body font-semibold',
        kind === 'primary' ? 'bg-maroon text-white hover:bg-maroon-deep' : 'border border-line-strong bg-card text-ink hover:border-ink-soft',
        className,
      )}
    >
      {children}
    </Link>
  );
}

/** Hairline inset to the text. On laptop the column padding grows by 4, so the inset does too. */
export function Divider({ inset = 0 }: { inset?: number }) {
  return <div className="ml-[var(--inset)] h-px bg-line lg:ml-[calc(var(--inset)+4px)]" style={{ ['--inset' as string]: `${inset}px` }} />;
}

export function PageTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-4 px-5 pt-6 lg:px-6 lg:pt-8">
      <h1 className="font-display text-display font-semibold tracking-[-0.6px]">{children}</h1>
      {aside}
    </div>
  );
}
