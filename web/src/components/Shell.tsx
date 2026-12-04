'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, type ReactNode } from 'react';

import { noteNavigation } from '@/lib/back';
import { useStore } from '@/lib/store';

import { Icon, type IconName } from './Icon';
import { Rail } from './Rail';
import { Wordmark } from './Wordmark';
import { cx, href } from './ui';

const nav: { path: string; label: string; icon: IconName }[] = [
  { path: '/', label: 'Feed', icon: 'home' },
  { path: '/explore/', label: 'Explore', icon: 'search' },
  { path: '/lists/', label: 'Lists', icon: 'lists' },
  { path: '/me/', label: 'You', icon: 'person' },
];

/** Screens that take the whole column and hide the bottom bar. */
const immersive = ['/recap/', '/rate/', '/restaurant/', '/post/', '/order/'];

/**
 * Three layouts from one tree (DESIGN.md section 6): phone (bottom bar), laptop (sidebar +
 * 640 column) and desktop (adds the right rail).
 */
export function Shell({ children }: { children: ReactNode }) {
  const path = usePathname() || '/';
  const norm = path.endsWith('/') ? path : `${path}/`;
  const isOn = (p: string) => (p === '/' ? norm === '/' : norm.startsWith(p));
  const full = immersive.some((p) => norm.startsWith(p));
  const router = useRouter();
  const { prefs } = useStore();
  const onboarding = norm.startsWith('/welcome/');

  // Count in-app moves so Back on a page opened from a link knows there's nowhere to go back to.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) first.current = false;
    else noteNavigation();
  }, [path]);

  // First open: ask for the halal standard before anything else.
  useEffect(() => {
    if (prefs === null && !onboarding) router.replace('/welcome/');
  }, [prefs, onboarding, router]);

  const skip = (
    <a href="#content" className="fixed top-4 left-4 z-[1200] -translate-y-24 rounded-md bg-maroon px-4 py-3 text-body font-semibold text-white focus:translate-y-0">
      Skip to content
    </a>
  );

  if (onboarding)
    return (
      <>
        {skip}
        <main id="content" tabIndex={-1} className="mx-auto min-h-dvh outline-none w-full max-w-[560px]">
          {children}
        </main>
      </>
    );
  if (prefs === null) return <div className="min-h-dvh bg-paper" />;

  return (
    <div className="min-h-dvh lg:flex lg:justify-center">
      {skip}
      <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line px-4 py-6 lg:flex">
        <Link href="/" className="px-3" aria-label="Sufra home">
          <Wordmark />
        </Link>
        <nav className="mt-8 flex flex-col gap-1" aria-label="Main">
          {nav.map((n) => {
            const on = isOn(n.path);
            return (
              <Link
                key={n.path}
                href={n.path}
                aria-current={on ? 'page' : undefined}
                className={cx(
                  'press flex h-12 items-center gap-3 rounded-full px-3 text-body',
                  on ? 'bg-sunken font-bold text-ink' : 'font-medium text-ink-soft hover:bg-sunken hover:text-ink',
                )}
              >
                <Icon name={n.icon} size={24} strokeWidth={on ? 2 : 1.75} />
                {n.label}
              </Link>
            );
          })}
        </nav>
        <Link href={href.rate()} className="press mt-6 flex h-12 items-center justify-center gap-2 rounded-md bg-maroon text-body font-semibold text-white hover:bg-maroon-deep">
          <Icon name="plus" size={20} strokeWidth={2.2} />
          Rate a place
        </Link>
        <p className="mt-auto px-3 text-caption text-muted">Restaurants are real. People and reviews are demo content.</p>
      </aside>

      <main id="content" tabIndex={-1} className={cx('mx-auto outline-none min-h-dvh w-full max-w-[560px] lg:mx-0 lg:w-[640px] lg:max-w-none lg:border-r lg:border-line', !full && 'pb-24 lg:pb-12')}>{children}</main>

      <aside className="sticky top-0 hidden h-dvh w-80 shrink-0 overflow-y-auto px-6 py-8 xl:block">
        <Rail />
      </aside>

      {!full && (
        <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-[1100] border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:hidden">
          <div className="mx-auto flex max-w-[560px] items-start">
            {nav.slice(0, 2).map((n) => (
              <TabLink key={n.path} {...n} on={isOn(n.path)} />
            ))}
            <div className="flex flex-1 justify-center pt-2">
              <Link href={href.rate()} aria-label="Rate a place" className="press flex size-11 items-center justify-center rounded-md bg-maroon text-white">
                <Icon name="plus" size={22} strokeWidth={2.2} />
              </Link>
            </div>
            {nav.slice(2).map((n) => (
              <TabLink key={n.path} {...n} on={isOn(n.path)} />
            ))}
          </div>
        </nav>
      )}
    </div>
  );
}

function TabLink({ path, label, icon, on }: { path: string; label: string; icon: IconName; on: boolean }) {
  return (
    <Link href={path} aria-current={on ? 'page' : undefined} className={cx('flex min-h-14 flex-1 flex-col items-center pt-3 pb-2', on ? 'text-ink' : 'text-ink-soft')}>
      <Icon name={icon} size={24} strokeWidth={on ? 2.1 : 1.75} />
      <span className={cx('mt-1 text-caption', on ? 'font-bold' : 'font-medium')}>{label}</span>
    </Link>
  );
}
