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

/** Score scale: great 4.5+, fine 3.0–4.4, low under 3. */
export function scoreTier(score: number): 'great' | 'fine' | 'low' {
  return score >= 4.5 ? 'great' : score >= 3 ? 'fine' : 'low';
}

const ringTone = { great: 'border-great bg-white text-great-ink', fine: 'border-fine bg-white text-fine-ink', low: 'border-low bg-white text-low-ink' } as const;
// Solid fills. White text on the amber fill would be 2.6:1, so the fine tier uses dark text.
const solidTone = { great: 'border-great bg-great text-white', fine: 'border-fine bg-fine text-ink', low: 'border-low bg-low text-white' } as const;

const sizes = { sm: 'size-8 text-caption', md: 'size-11 text-small', lg: 'size-16 text-title' } as const;

/** White circle with a coloured ring (default), or a solid circle filled by tier. */
export function Score({ value, size = 'md', solid, className }: { value: number; size?: keyof typeof sizes; solid?: boolean; className?: string }) {
  const t = scoreTier(value);
  return (
    <span
      className={cx('inline-flex shrink-0 items-center justify-center rounded-full border-2 font-bold tabular-nums tracking-[-0.3px]', sizes[size], solid ? solidTone[t] : ringTone[t], className)}
      aria-label={`Score ${value.toFixed(1)} out of 5`}
    >
      {value.toFixed(1)}
    </span>
  );
}

/** A user photo, or a plain empty slot with a small camera when there isn't one. */
export function Photo({ src, alt, className }: { src?: string; alt: string; className?: string }) {
  if (src)
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt={alt} className={cx('block rounded-lg bg-photo object-cover', className)} />;
  return (
    <span role="img" aria-label={`No photo yet: ${alt}`} className={cx('flex items-center justify-center rounded-lg bg-photo text-faint', className)}>
      <svg width={20} height={20} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2l1.5-2h6l1.5 2h2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" />
        <circle cx={12} cy={12.5} r={3.25} />
      </svg>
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

// Neutral chips; only warnings keep a colour (in text, not fill).
const tagTones = {
  neutral: 'bg-sunken text-ink-soft',
  maroon: 'bg-sunken text-ink-soft',
  olive: 'bg-sunken text-great-ink',
  ochre: 'bg-sunken text-fine-ink',
} as const;

export function Tag({ children, tone: t = 'neutral' }: { children: ReactNode; tone?: keyof typeof tagTones }) {
  return <span className={cx('inline-flex h-7 items-center rounded-full px-3 text-small font-medium', tagTones[t])}>{children}</span>;
}

export function Chip({ label, active, onClick }: { label: string; active?: boolean; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      data-hit="44"
      className={cx(
        // 36 visual, 44 hit area (DESIGN.md section 1): the ::after reaches 4px above and below.
        'press relative h-9 shrink-0 rounded-full border px-3 text-small font-medium after:absolute after:inset-x-0 after:-inset-y-1 after:content-[\'\']',
        active ? 'border-ink bg-ink text-white' : 'border-transparent bg-sunken text-ink hover:border-line',
      )}
    >
      {label}
    </button>
  );
}

export function Tabs<K extends string>({ options, value, onChange }: { options: { key: K; label: string }[]; value: K; onChange: (k: K) => void }) {
  return (
    <div className="flex gap-6" role="tablist">
      {options.map((o) => {
        const on = o.key === value;
        return (
          <button
            key={o.key}
            type="button"
            role="tab"
            aria-selected={on}
            onClick={() => onChange(o.key)}
            className={cx('-mb-px min-h-11 border-b-2 text-body transition-colors duration-150 ease-out', on ? 'border-ink font-bold text-ink' : 'border-transparent font-medium text-ink-soft hover:text-ink')}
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
