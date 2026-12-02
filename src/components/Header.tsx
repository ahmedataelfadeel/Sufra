import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { color, font, PAD } from '../theme';
import { Icon } from './Icon';
import { T, Tap } from './ui';

/**
 * One header system for every screen:
 * - Tab screens: Wordmark, then PageTitle.
 * - Pushed screens: BackBar, then PageTitle.
 * - Modals: ModalBar (Cancel · title · action).
 */

export const WORDMARK = 26;

/** The big page title. Figtree 800, ink. */
export function PageTitle({ title, sub, style }: { title: string; sub?: string; style?: object }) {
  return (
    <View style={style}>
      <T accessibilityRole="header" style={{ fontFamily: font.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, color: color.ink }}>{title}</T>
      {!!sub && <T style={{ fontSize: 17, lineHeight: 23, color: color.inkSoft, marginTop: 2 }}>{sub}</T>}
    </View>
  );
}

/** "← Lists". The label names where Back goes. */
export function BackBar({ label = 'Back', fallback = '/', right }: { label?: string; fallback?: string; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', height: 52, paddingHorizontal: PAD - 8 }}>
      <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace(fallback as never))} accessibilityLabel={label === 'Back' ? 'Back' : `Back to ${label}`} style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
        <Icon name="arrowLeft" size={22} strokeWidth={1.8} />
        <T style={{ fontFamily: font.semibold, fontSize: 17 }}>{label}</T>
      </Tap>
      {right}
    </View>
  );
}

/** Modal header: left action, centred title, right action. */
export function ModalBar({ title, left, right }: { title: string; left: ReactNode; right?: ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: PAD - 6 }}>
      <View style={{ flex: 1, alignItems: 'flex-start' }}>{left}</View>
      <T style={{ fontFamily: font.bold, fontSize: 18 }}>{title}</T>
      <View style={{ flex: 1, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

/** Two or three options, one selected. Selected is rust with white text. */
export function Segment<K extends string>({ options, value, onChange, stretch }: { options: readonly (readonly [K, string])[]; value: K; onChange: (k: K) => void; stretch?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', padding: 2, borderRadius: 8, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper }}>
      {options.map(([k, label]) => {
        const on = value === k;
        return (
          <Tap key={k} onPress={() => onChange(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: stretch ? 1 : undefined, height: 36, minWidth: 64, paddingHorizontal: 14, borderRadius: 6, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.maroon : 'transparent' }}>
            <T style={{ fontFamily: font.semibold, fontSize: 15, color: on ? color.white : color.ink }}>{label}</T>
          </Tap>
        );
      })}
    </View>
  );
}

/** Section heading inside a page, e.g. "Your collections". */
export const sectionTitle = { fontFamily: font.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.3 } as const;
