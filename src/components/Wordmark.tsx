import { View } from 'react-native';

import { color, font } from '../theme';
import { T } from './ui';

/** "sufra" in Hanken Grotesk 800, lowercase and tight, with سفرة in Reem Kufi beside it. */
export function Wordmark() {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 8 }} accessibilityRole="header" accessibilityLabel="Sufra">
      <T style={{ fontFamily: font.extrabold, fontSize: 28, lineHeight: 32, letterSpacing: -1.2, color: color.maroon }}>sufra</T>
      <T style={{ fontFamily: font.arabic, fontSize: 19, lineHeight: 24, color: color.maroon }}>سفرة</T>
    </View>
  );
}
