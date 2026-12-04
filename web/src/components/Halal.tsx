import { monthLabel } from '@data/queries';
import type { HalalInfo } from '@data/types';

import { Icon } from './Icon';
import { Tag, cx } from './ui';

type Tone = 'maroon' | 'olive' | 'neutral' | 'ochre';

const pathLabel: Record<HalalInfo['path'], { tag: string; tone: Tone }> = {
  certified: { tag: 'Certified', tone: 'maroon' },
  team: { tag: 'Team-verified', tone: 'olive' },
  listed: { tag: 'Fully halal', tone: 'maroon' },
};

/** One-line facts used in cards. Only confirmed facts get a tag. */
export function HalalTags({ halal, max = 4 }: { halal: HalalInfo; max?: number }) {
  const tags: { label: string; tone: Tone }[] = [{ label: pathLabel[halal.path].tag, tone: pathLabel[halal.path].tone }];
  if (halal.zabiha != null) tags.push({ label: halal.zabiha ? 'Zabiha' : 'Non-zabiha', tone: 'neutral' });
  if (halal.slaughter) tags.push({ label: halal.slaughter === 'hand' ? 'Hand-slaughtered' : 'Machine-slaughtered', tone: 'neutral' });
  if (halal.servesPork) tags.push({ label: 'Serves pork', tone: 'ochre' });
  if (halal.servesAlcohol != null) tags.push(halal.servesAlcohol ? { label: 'Serves alcohol & wine', tone: 'ochre' } : { label: 'No alcohol', tone: 'neutral' });
  if (halal.crossContamination != null) tags.push(halal.crossContamination ? { label: 'Shared kitchen', tone: 'ochre' } : { label: 'Cooked separately', tone: 'neutral' });
  return (
    <div className="flex flex-wrap gap-2">
      {tags.slice(0, max).map((t) => (
        <Tag key={t.label} tone={t.tone}>
          {t.label}
        </Tag>
      ))}
    </div>
  );
}

const UNKNOWN = 'Not confirmed yet';

/** The full "how is this halal" panel on a restaurant page. */
export function HalalPanel({ halal }: { halal: HalalInfo }) {
  const rows: { label: string; value: string; ok: boolean | null }[] = [
    { label: 'Zabiha', value: halal.zabiha == null ? UNKNOWN : halal.zabiha ? 'Yes' : 'No, general halal', ok: halal.zabiha ? true : null },
    { label: 'Slaughter', value: halal.slaughter == null ? UNKNOWN : halal.slaughter === 'hand' ? 'By hand' : 'Machine', ok: null },
    { label: 'Pork', value: halal.servesPork == null ? UNKNOWN : halal.servesPork ? 'On the menu' : 'None', ok: halal.servesPork == null ? null : !halal.servesPork },
    { label: 'Alcohol & wine', value: halal.servesAlcohol == null ? UNKNOWN : halal.servesAlcohol ? 'Served on site' : 'None served', ok: halal.servesAlcohol == null ? null : !halal.servesAlcohol },
    {
      label: 'Cross-contamination',
      value: halal.crossContamination == null ? UNKNOWN : halal.crossContamination ? 'Shares equipment with non-halal food' : 'Halal food cooked separately',
      ok: halal.crossContamination == null ? null : !halal.crossContamination,
    },
  ];
  const head = {
    certified: { eyebrow: 'Certified halal', title: halal.certifier ?? 'Certified', icon: 'seal' as const, fg: 'text-maroon', bg: 'bg-maroon-tint' },
    team: { eyebrow: 'Verified by the Sufra team', title: 'Confirmed with the restaurant', icon: 'shield' as const, fg: 'text-olive', bg: 'bg-olive-tint' },
    listed: { eyebrow: 'Restaurant says fully halal', title: 'Sufra check pending', icon: 'shield' as const, fg: 'text-maroon', bg: 'bg-maroon-tint' },
  }[halal.path];

  return (
    <section className="overflow-hidden rounded-lg border border-line bg-card">
      <div className={cx('flex gap-3 p-4', head.bg)}>
        <Icon name={head.icon} size={28} className={head.fg} />
        <div>
          <p className={cx('eyebrow', head.fg)}>{head.eyebrow}</p>
          <p className="mt-1 text-heading font-semibold">{head.title}</p>
          <p className="mt-1 text-small text-ink-soft">Info checked {monthLabel(halal.verifiedAt)}</p>
        </div>
      </div>
      <dl>
        {rows.map((r) => {
          const unknown = r.value === UNKNOWN;
          return (
            <div key={r.label} className="flex items-center border-t border-line px-4 py-3 first:border-t-0">
              <dt className="w-32 shrink-0 text-small text-muted">{r.label}</dt>
              <dd className={cx('flex-1', unknown ? 'text-small text-muted' : 'text-body font-semibold')}>{r.value}</dd>
              {r.ok === true && <Icon name="check" size={18} className="text-olive" strokeWidth={2.2} />}
              {r.ok === false && <Icon name="x" size={16} className="text-ochre" strokeWidth={2.2} />}
            </div>
          );
        })}
      </dl>
      <div className="flex flex-col gap-1 border-t border-line bg-paper px-4 py-3">
        {halal.note ? <p className="text-small text-ink-soft">{halal.note}</p> : null}
        <p className="text-caption text-muted">
          Source:{' '}
          <a href={halal.source.url} target="_blank" rel="noreferrer" className="-my-3 inline-flex min-h-11 items-center font-semibold text-maroon underline-offset-2 hover:underline">
            {halal.source.label}
          </a>
        </p>
      </div>
    </section>
  );
}

/** How a place measures up against your halal standard. */
export function StandardBanner({ check }: { check: import('@data/queries').PrefCheck }) {
  const look = {
    meets: { bg: 'bg-olive-tint', fg: 'text-olive', icon: 'check' as const, title: 'Fits your halal standard' },
    unknown: { bg: 'bg-sunken', fg: 'text-ink-soft', icon: 'shield' as const, title: 'Might fit your halal standard' },
    fails: { bg: 'bg-ochre-tint', fg: 'text-ochre-deep', icon: 'x' as const, title: 'Doesn’t fit your halal standard' },
  }[check.status];
  return (
    <div className={cx('flex gap-3 rounded-md p-3', look.bg)}>
      <Icon name={look.icon} size={20} className={cx('shrink-0', look.fg)} strokeWidth={2} />
      <div className="text-small">
        <p className={cx('font-semibold', look.fg)}>{look.title}</p>
        {check.fails.length > 0 && <p className="text-ink">{check.fails.join(' · ')}</p>}
        {check.unknown.length > 0 && <p className="text-ink-soft">Not confirmed yet: {check.unknown.join(', ').toLowerCase()}</p>}
        {check.status === 'meets' && <p className="text-ink-soft">Every part of your standard is confirmed.</p>}
      </div>
    </div>
  );
}
