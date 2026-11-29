import { router } from 'expo-router';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { useMyRecap } from '../data/useRecap';
import { color, radius, scoreTier, space } from '../theme';
import { Icon } from './Icon';
import { T, Tap } from './ui';

const fill = { great: color.great, fine: color.fine, low: color.low } as const;

/** Slim row that opens the monthly recap: one square per spot, coloured by your score. */
export function RecapBanner({ style }: { style?: StyleProp<ViewStyle> }) {
  const recap = useMyRecap();
  if (!recap) return null;
  const latest = new Map<string, number>();
  for (const r of recap.ratings) latest.set(r.restaurantId, r.score);
  const squares = [...latest.values()].slice(0, 9);
  const n = recap.cuisines.length;
  return (
    <Tap
      onPress={() => router.push('/recap')}
      accessibilityLabel={`Your ${recap.monthName}: open your recap`}
      style={[{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.md, minHeight: 64, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.white }, style]}
    >
      <View style={{ width: 40, height: 40, flexDirection: 'row', flexWrap: 'wrap', gap: 3 }}>
        {Array.from({ length: 9 }, (_, i) => (
          <View key={i} style={{ width: 11.3, height: 11.3, borderRadius: 2, backgroundColor: squares[i] != null ? fill[scoreTier(squares[i])] : color.sunken }} />
        ))}
      </View>
      <View style={{ flex: 1 }}>
        <T v="bodyStrong" style={{ fontSize: 15, lineHeight: 20 }}>
          Your {recap.monthName}
        </T>
        <T v="small" numberOfLines={1}>
          {recap.places} spots · {n} {n === 1 ? 'cuisine' : 'cuisines'} · top pick {recap.top.place.name}
        </T>
      </View>
      <Icon name="chevronRight" size={20} color={color.inkSoft} />
    </Tap>
  );
}
