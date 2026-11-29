import { router } from 'expo-router';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useMyRecap } from '../data/useRecap';
import { color, radius, space } from '../theme';
import { Icon } from './Icon';
import { T, Tap } from './ui';

// ── Recap banner: the entry point to the monthly recap ─────────────────────

export function RecapBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const recap = useMyRecap();
  if (!recap) return null;
  return (
    <Tap onPress={() => router.push('/recap')} accessibilityLabel={`Open your ${recap.monthName} recap`} style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: color.maroon }, style]}>
      <View style={{ flex: 1 }}>
        <T v="eyebrow" style={{ color: color.maroonTint }}>Your {recap.monthName} recap</T>
        <T v="heading" style={{ color: color.paper, marginTop: space.xs }}>
          {recap.places} spots, {recap.cuisines.length} {recap.cuisines.length === 1 ? 'cuisine' : 'cuisines'}. See how you ate.
        </T>
      </View>
      <Icon name="chevronRight" size={20} color={color.paper} />
    </Tap>
  );
}
