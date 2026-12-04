'use client';

import { ANCHORS, type Anchor, fmtMiles, matchedDish, matchesFilters, matchesQuery, milesFrom } from '@data/queries';
import type { HalalFilter } from '@data/types';
import dynamic from 'next/dynamic';
import { useEffect, useMemo, useState } from 'react';

import { Icon } from '@/components/Icon';
import { PlaceRow } from '@/components/PlaceRow';
import { Chip, Divider, PageTitle, cx, dot, priceLabel } from '@/components/ui';
import { usePrefs } from '@/lib/prefs';
import { useStore } from '@/lib/store';

const PlacesMap = dynamic(() => import('@/components/PlacesMap').then((m) => m.PlacesMap), { ssr: false });

const FILTERS: { key: HalalFilter; label: string; excludes?: HalalFilter }[] = [
  { key: 'zabiha', label: 'Zabiha', excludes: 'nonZabiha' },
  { key: 'nonZabiha', label: 'Non-zabiha', excludes: 'zabiha' },
  { key: 'hand', label: 'Hand-slaughtered', excludes: 'machine' },
  { key: 'machine', label: 'Machine-slaughtered', excludes: 'hand' },
  { key: 'noPork', label: 'No pork' },
  { key: 'noAlcohol', label: 'No alcohol or wine' },
  { key: 'noCross', label: 'No cross-contamination' },
];
const SUGGESTIONS = ['birria', 'biryani', 'shawarma', 'dumplings', 'burger', 'koobideh'];
const PAGE = 40;

export default function Explore() {
  const { restaurants, stats } = useStore();
  const [q, setQ] = useState('');
  const [filters, setFilters] = useState<Set<HalalFilter>>(new Set());
  const [view, setView] = useState<'list' | 'map'>('list');
  const [sort, setSort] = useState<'top' | 'near'>('near');
  const [anchor, setAnchor] = useState<Anchor>(ANCHORS[0]);
  const [certifiedOnly, setCertifiedOnly] = useState(false);
  const [limit, setLimit] = useState(PAGE);
  const { visible, answered } = usePrefs();
  const [mineOnly, setMineOnly] = useState(true);
  const tailored = answered && mineOnly;

  const toggle = (f: (typeof FILTERS)[number]) =>
    setFilters((prev) => {
      const next = new Set(prev);
      if (next.has(f.key)) next.delete(f.key);
      else {
        next.add(f.key);
        if (f.excludes) next.delete(f.excludes);
      }
      return next;
    });

  // Distance is from the chosen anchor; top rated breaks ties by distance.
  const results = useMemo(() => {
    return restaurants
      .filter((r) => (!tailored || visible(r)) && matchesQuery(r, q) && matchesFilters(r, filters) && (!certifiedOnly || r.halal.path === 'certified'))
      .map((r) => ({ r, d: milesFrom(r, anchor), s: stats(r.id).avg }))
      .sort((a, b) => (sort === 'top' ? b.s - a.s || a.d - b.d : a.d - b.d));
  }, [restaurants, q, filters, sort, stats, anchor, certifiedOnly, tailored, visible]);
  useEffect(() => setLimit(PAGE), [q, filters, sort, certifiedOnly, anchor, tailored]);
  const shown = results.slice(0, limit);
  const mapPlaces = useMemo(() => results.map((x) => x.r), [results]);

  return (
    <div>
      <PageTitle>Explore</PageTitle>
      <div className="px-5 lg:px-6">
        <label className="mt-3 flex h-11 items-center gap-2 rounded-md bg-sunken px-3 focus-within:ring-2 focus-within:ring-maroon/40">
          <Icon name="search" size={18} className="text-muted" />
          <span className="sr-only">Search</span>
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search a dish, like “birria”"
            className="h-11 min-w-0 flex-1 bg-transparent text-body placeholder:text-muted focus:outline-none"
            type="search"
          />
        </label>
        {!q && (
          <>
            <p className="mt-2 text-small text-muted">Everything here is halal, so skip the word. Try:</p>
            <div className="no-scrollbar -mx-5 flex overflow-x-auto px-5 lg:-mx-6 lg:px-6">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => setQ(s)} className="flex min-h-11 shrink-0 items-center pr-4 text-small font-semibold text-maroon hover:underline">
                  {s}
                </button>
              ))}
            </div>
          </>
        )}
      </div>

      {answered && (
        <p className="mt-3 flex flex-wrap items-center gap-x-2 px-5 text-small text-ink-soft lg:px-6">
          <Icon name="shield" size={16} className="text-maroon" />
          {tailored ? 'Showing places that fit your halal standard.' : 'Showing every place, including ones outside your standard.'}
          <button type="button" onClick={() => setMineOnly((v) => !v)} className="-my-3 inline-flex min-h-11 items-center font-semibold text-maroon hover:underline">
            {tailored ? 'Show all' : 'Only mine'}
          </button>
        </p>
      )}

      <div className="no-scrollbar mt-3 flex gap-2 overflow-x-auto px-5 lg:px-6">
        <Chip label="Certified" active={certifiedOnly} onClick={() => setCertifiedOnly((v) => !v)} />
        {FILTERS.map((f) => (
          <Chip key={f.key} label={f.label} active={filters.has(f.key)} onClick={() => toggle(f)} />
        ))}
      </div>

      <div className="no-scrollbar mt-3 flex items-center gap-4 overflow-x-auto px-5 lg:px-6">
        <span className="eyebrow shrink-0 text-muted">Near</span>
        {ANCHORS.map((a) => (
          <button
            key={a.key}
            type="button"
            onClick={() => setAnchor(a)}
            aria-pressed={a.key === anchor.key}
            className={cx('shrink-0 py-1 text-body', a.key === anchor.key ? 'font-semibold text-maroon underline decoration-2 underline-offset-4' : 'font-medium text-ink-soft hover:text-ink')}
          >
            {a.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3 border-b border-line px-5 pb-3 lg:px-6">
        <p className="text-small text-ink-soft">
          <span className="font-semibold text-ink">{results.length.toLocaleString('en-US')}</span> places
        </p>
        <span className="text-small text-muted" aria-hidden="true">
          ·
        </span>
        {(['top', 'near'] as const).map((s) => (
          <button key={s} type="button" onClick={() => setSort(s)} aria-pressed={sort === s} className={cx('text-small', sort === s ? 'font-semibold text-ink' : 'text-muted hover:text-ink')}>
            {s === 'top' ? 'Top rated' : 'Nearest'}
          </button>
        ))}
        <span className="flex-1" />
        <button type="button" onClick={() => setView((v) => (v === 'list' ? 'map' : 'list'))} className="press flex items-center gap-2 rounded-md px-2 py-1 text-body font-semibold text-maroon hover:bg-maroon-tint">
          <Icon name={view === 'list' ? 'map' : 'list'} size={20} />
          {view === 'list' ? 'Map' : 'List'}
        </button>
      </div>

      {view === 'map' ? (
        <PlacesMap places={mapPlaces} center={anchor} />
      ) : results.length === 0 ? (
        <div className="px-6 py-12 text-center">
          <p className="text-heading font-semibold">Nothing matches yet</p>
          <p className="mt-1 text-small text-ink-soft">Try fewer filters. Unconfirmed facts never match a filter, so newer listings can drop out.</p>
        </div>
      ) : (
        <>
          <ol>
            {shown.map(({ r, d }, i) => {
              const dish = matchedDish(r, q);
              return (
                <li key={r.id}>
                  {i > 0 && <Divider inset={60} />}
                  <PlaceRow place={r} rank={i + 1} subtitle={dot(dish && `${dish[0].toUpperCase()}${dish.slice(1)}`, r.cuisine, fmtMiles(d), priceLabel(r.price), r.neighborhood)} />
                </li>
              );
            })}
          </ol>
          <div className="px-5 py-6 text-center lg:px-6">
            {results.length > shown.length ? (
              <button type="button" onClick={() => setLimit((l) => l + PAGE)} className="press h-11 rounded-md border border-line-strong bg-card px-4 text-body font-semibold hover:border-ink-soft">
                Show more ({(results.length - shown.length).toLocaleString('en-US')} left)
              </button>
            ) : null}
            <p className="mt-3 text-caption text-muted">Certified listings come from HMS and HFSAA, checked Nov 2026.</p>
          </div>
        </>
      )}
    </div>
  );
}
