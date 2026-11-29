import { View } from 'react-native';

import { monthLabel } from '../data/store';
import type { HalalInfo } from '../data/types';
import { color, radius, space } from '../theme';
import { Icon } from './Icon';
import { T, Tag } from './ui';

/** One-line facts used in cards. Ordered by what people ask about first. */
export function HalalTags({ halal, max = 4 }: { halal: HalalInfo; max?: number }) {
  const tags: { label: string; tone: 'maroon' | 'olive' | 'neutral' | 'ochre' }[] = [];
  tags.push(halal.path === 'certified' ? { label: 'Certified', tone: 'maroon' } : { label: 'Team-verified', tone: 'olive' });
  tags.push({ label: halal.zabiha ? 'Zabiha' : 'Non-zabiha', tone: 'neutral' });
  tags.push({ label: halal.slaughter === 'hand' ? 'Hand-slaughtered' : 'Machine-slaughtered', tone: 'neutral' });
  tags.push(halal.servesAlcohol ? { label: 'Serves alcohol', tone: 'ochre' } : { label: 'No alcohol', tone: 'neutral' });
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
      {tags.slice(0, max).map((t) => (
        <Tag key={t.label} tone={t.tone}>
          {t.label}
        </Tag>
      ))}
    </View>
  );
}

/** The full "how is this halal" panel on a restaurant page. */
export function HalalPanel({ halal }: { halal: HalalInfo }) {
  const rows: { label: string; value: string; ok: boolean | null }[] = [
    { label: 'Zabiha', value: halal.zabiha ? 'Yes' : 'No, general halal', ok: halal.zabiha ? true : null },
    { label: 'Slaughter', value: halal.slaughter === 'hand' ? 'By hand' : 'Machine', ok: null },
    { label: 'Alcohol', value: halal.servesAlcohol ? 'Served on site' : 'None served', ok: !halal.servesAlcohol },
    { label: 'Pork', value: halal.servesPork ? 'On the menu' : 'None', ok: !halal.servesPork },
  ];
  const certified = halal.path === 'certified';
  return (
    <View style={{ backgroundColor: color.card, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, overflow: 'hidden' }}>
      <View style={{ flexDirection: 'row', gap: space.md, padding: space.lg, backgroundColor: certified ? color.maroonTint : color.oliveTint }}>
        <Icon name={certified ? 'seal' : 'shield'} size={28} color={certified ? color.maroon : color.olive} />
        <View style={{ flex: 1 }}>
          <T v="eyebrow" style={{ color: certified ? color.maroon : color.olive }}>
            {certified ? 'Certified halal' : 'Verified by the Sufra team'}
          </T>
          <T v="heading" style={{ marginTop: 3 }}>
            {certified ? halal.certifier : 'Confirmed with the restaurant'}
          </T>
          <T v="small" style={{ marginTop: 2 }}>
            Last checked {monthLabel(halal.verifiedAt)}
          </T>
        </View>
      </View>
      {rows.map((r, i) => (
        <View
          key={r.label}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: space.lg,
            paddingVertical: 11,
            borderTopWidth: i === 0 ? 0 : 1,
            borderTopColor: color.line,
          }}
        >
          <T v="small" style={{ width: 92, color: color.muted }}>
            {r.label}
          </T>
          <T v="bodyStrong" style={{ flex: 1, fontSize: 14 }}>
            {r.value}
          </T>
          {r.ok === true && <Icon name="check" size={18} color={color.olive} strokeWidth={2.2} />}
          {r.ok === false && <Icon name="x" size={16} color={color.ochre} strokeWidth={2.2} />}
        </View>
      ))}
      {halal.note ? (
        <View style={{ paddingHorizontal: space.lg, paddingVertical: space.md, borderTopWidth: 1, borderTopColor: color.line, backgroundColor: color.paper }}>
          <T v="small">{halal.note}</T>
        </View>
      ) : null}
    </View>
  );
}
