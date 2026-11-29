'use client';

import Link from 'next/link';
import { useMemo, useState } from 'react';

import { Icon } from '@/components/Icon';
import { PlaceRow } from '@/components/PlaceRow';
import { Avatar, ButtonLink, Divider, PageTitle, Tabs, cx, href } from '@/components/ui';
import { useStore } from '@/lib/store';

type Tab = 'been' | 'want' | 'board';

export default function Lists() {
  const { ratings, me, wantToTry, restaurant, follows, user } = useStore();
  const [tab, setTab] = useState<Tab>('been');

  const been = useMemo(() => ratings.filter((r) => r.userId === me.id).sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt)), [ratings, me.id]);
  const want = (wantToTry[me.id] ?? []).map((id) => restaurant(id)).filter((p) => !!p);
  // Leaderboard among you + the people you follow, by places rated.
  const board = useMemo(() => {
    const circle = [me.id, ...(follows[me.id] ?? [])];
    return circle.map((id) => ({ u: user(id)!, n: new Set(ratings.filter((r) => r.userId === id).map((r) => r.restaurantId)).size })).sort((a, b) => b.n - a.n);
  }, [follows, me.id, ratings, user]);

  return (
    <div>
      <PageTitle>Lists</PageTitle>
      <div className="mt-3 border-b border-line px-5 lg:px-6">
        <Tabs
          value={tab}
          onChange={setTab}
          options={[
            { key: 'been', label: `Been ${been.length}` },
            { key: 'want', label: `Want to try ${want.length}` },
            { key: 'board', label: 'Leaderboard' },
          ]}
        />
      </div>

      {tab === 'been' &&
        (been.length ? (
          <>
            <p className="px-5 pt-3 text-caption font-medium text-muted lg:px-6">Ranked by your own scores</p>
            <ol>
              {been.map((r, i) => (
                <li key={r.id}>
                  {i > 0 && <Divider inset={60} />}
                  <PlaceRow place={restaurant(r.restaurantId)!} rank={i + 1} score={r.score} showFriends={false} />
                </li>
              ))}
            </ol>
          </>
        ) : (
          <Empty title="Nowhere yet" body="Rate a place and it lands here, ranked against everywhere else you’ve been." cta />
        ))}

      {tab === 'want' &&
        (want.length ? (
          <ul>
            {want.map((p, i) => (
              <li key={p!.id}>
                {i > 0 && <Divider inset={20} />}
                <PlaceRow place={p!} />
              </li>
            ))}
          </ul>
        ) : (
          <Empty title="Save places for later" body="Tap the bookmark on a friend’s post and it shows up here." />
        ))}

      {tab === 'board' && (
        <>
          <p className="flex items-center gap-2 px-5 pt-3 text-caption font-medium text-muted lg:px-6">
            <Icon name="trophy" size={16} className="text-ochre" />
            Most halal spots rated, among people you follow
          </p>
          <ol className="mt-1">
            {board.map(({ u, n }, i) => {
              const mine = u.id === me.id;
              return (
                <li key={u.id}>
                  <Link href={mine ? '/me/' : href.user(u.id)} className={cx('press flex items-center gap-3 px-5 py-3 lg:px-6', mine ? 'bg-maroon-tint' : 'hover:bg-sunken/60')}>
                    <span className={cx('w-7 text-center font-display text-heading font-semibold', i < 3 ? 'text-maroon' : 'text-muted')}>{i + 1}</span>
                    <Avatar user={u} size={40} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-heading font-semibold">{mine ? 'You' : u.name}</span>
                      <span className="block text-caption font-medium text-muted">@{u.handle}</span>
                    </span>
                    <span className="font-display text-title font-bold">{n}</span>
                  </Link>
                </li>
              );
            })}
          </ol>
        </>
      )}
    </div>
  );
}

function Empty({ title, body, cta }: { title: string; body: string; cta?: boolean }) {
  return (
    <div className="flex flex-col items-center px-6 py-12 text-center">
      <p className="font-display text-title font-semibold">{title}</p>
      <p className="mt-2 max-w-72 text-small text-ink-soft">{body}</p>
      {cta && (
        <ButtonLink href={href.rate()} className="mt-4">
          Rate a place
        </ButtonLink>
      )}
    </div>
  );
}
