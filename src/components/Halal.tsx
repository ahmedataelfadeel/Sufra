import { Linking, View } from 'react-native';

import { monthLabel, type PrefCheck } from '../data/store';
import type { HalalInfo } from '../data/types';
import { color, font, radius, space } from '../theme';
import { Icon } from './Icon';
import { T, Tag } from './ui';

type Tone = 'maroon' | 'olive' | 'neutral' | 'ochre';

const pathLabel: Record<HalalInfo['path'], { tag: string; tone: Tone }> = {
  certified: { tag: 'Certified', tone: 'maroon' },
  team: { tag: 'Team-verified', tone: 'olive' },
  listed: { tag: 'Fully halal', tone: 'maroon' },
};

/** One-line facts used in cards. Only confirmed facts get a tag. */
export function HalalTags({ halal, max = 4, bare }: { halal: HalalInfo; max?: number; bare?: boolean }) {
  const tags: { label: string; tone: Tone }[] = [{ label: pathLabel[halal.path].tag, tone: pathLabel[halal.path].tone }];
  if (halal.zabiha != null) tags.push({ label: halal.zabiha ? 'Zabiha' : 'Non-zabiha', tone: 'neutral' });
  if (halal.slaughter) tags.push({ label: halal.slaughter === 'hand' ? 'Hand-slaughtered' : 'Machine-slaughtered', tone: 'neutral' });
  if (halal.servesPork) tags.push({ label: 'Serves pork', tone: 'ochre' });
  if (halal.servesAlcohol != null) tags.push(halal.servesAlcohol ? { label: 'Serves alcohol & wine', tone: 'ochre' } : { label: 'No alcohol', tone: 'neutral' });
  if (halal.crossContamination != null) tags.push(halal.crossContamination ? { label: 'Shared kitchen', tone: 'ochre' } : { label: 'Cooked separately', tone: 'neutral' });
  const chips = tags.slice(0, max).map((t) => (
    <Tag key={t.label} tone={t.tone}>
      {t.label}
    </Tag>
  ));
  // `bare` returns the chips alone, to sit in a row the caller already lays out.
  if (bare) return <>{chips}</>;
  return <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>{chips}</View>;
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
    certified: { eyebrow: 'Certified halal', title: halal.certifier ?? 'Certified', icon: 'seal' as const, fg: color.ink, bg: color.sunken },
    team: { eyebrow: 'Verified by the Sufra team', title: halal.distributor ? `Meat from ${halal.distributor}` : 'Confirmed with the restaurant', icon: 'shield' as const, fg: color.olive, bg: color.oliveTint },
    listed: { eyebrow: 'Restaurant says fully halal', title: 'Sufra check pending', icon: 'shield' as const, fg: color.ink, bg: color.sunken },
  }[halal.path];

  return (
    <View style={{ backgroundColor: color.card, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, backgroundColor: head.bg }}>
        <Icon name={head.icon} size={28} color={head.fg} />
        <View style={{ flex: 1 }}>
          <T v="eyebrow" style={{ color: head.fg }}>
            {head.eyebrow}
          </T>
          <T v="heading" style={{ marginTop: 4 }}>
            {head.title}
          </T>
          <T v="small" style={{ marginTop: 4 }}>
            Info checked {monthLabel(halal.verifiedAt)}
          </T>
        </View>
      </View>
      {rows.map((r, i) => {
        const unknown = r.value === UNKNOWN;
        return (
          <View
            key={r.label}
            style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: 12, borderTopWidth: i === 0 ? 0 : 1, borderTopColor: color.line }}
          >
            <T v="small" style={{ width: 136, color: color.muted }}>
              {r.label}
            </T>
            <T v={unknown ? 'small' : 'bodyStrong'} style={{ flex: 1, color: unknown ? color.muted : color.ink }}>
              {r.value}
            </T>
            {r.ok === true && <Icon name="check" size={18} color={color.olive} strokeWidth={2.2} />}
            {r.ok === false && <Icon name="x" size={16} color={color.ink} strokeWidth={2.2} />}
          </View>
        );
      })}
      <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.paper, gap: 4 }}>
        {halal.note ? <T v="small">{halal.note}</T> : null}
        <T v="caption">
          Source:{' '}
          <T v="caption" style={{ color: color.maroon, fontFamily: font.semibold }} onPress={() => Linking.openURL(halal.source.url)}>
            {halal.source.label}
          </T>
        </T>
      </View>
    </View>
  );
}

/** How a place measures up against your halal standard. */
export function StandardBanner({ check }: { check: PrefCheck }) {
  const look = {
    meets: { bg: color.oliveTint, fg: color.olive, icon: 'check' as const, title: 'Fits your halal standard' },
    unknown: { bg: color.sunken, fg: color.inkSoft, icon: 'shield' as const, title: 'Might fit your halal standard' },
    fails: { bg: color.ochreTint, fg: color.ochreDeep, icon: 'x' as const, title: 'Doesn\u2019t fit your halal standard' },
  }[check.status];
  return (
    <View style={{ flexDirection: 'row', gap: space.md, padding: space.md, borderRadius: radius.md, backgroundColor: look.bg }}>
      <Icon name={look.icon} size={20} color={look.fg} strokeWidth={2} />
      <View style={{ flex: 1 }}>
        <T v="smallStrong" style={{ color: look.fg }}>
          {look.title}
        </T>
        {check.fails.length > 0 && <T v="small" style={{ color: color.ink }}>{check.fails.join(' · ')}</T>}
        {check.unknown.length > 0 && <T v="small">Not confirmed yet: {check.unknown.join(', ').toLowerCase()}</T>}
        {check.status === 'meets' && <T v="small">Every part of your standard is confirmed.</T>}
      </View>
    </View>
  );
}
