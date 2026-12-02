import { View } from 'react-native';

import { color, font } from '../theme';
import { T } from './ui';

/** "sufra" in Hanken Grotesk 800, lowercase and tight, with سفرة in Reem Kufi beside it. */
export function Wordmark({ tint = color.maroon, size = 28 }: { tint?: string; size?: number }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }} accessibilityRole="header" accessibilityLabel="Sufra">
      <T style={{ fontFamily: font.extrabold, fontSize: size, lineHeight: size * 1.15, letterSpacing: -size * 0.043, color: tint }}>sufra</T>
      <T style={{ fontFamily: font.arabic, fontSize: size * 0.68, lineHeight: size * 0.86, color: tint }}>سفرة</T>
    </View>
  );
}
