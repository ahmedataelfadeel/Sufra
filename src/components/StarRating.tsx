import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { color } from '../theme';
import { Tap } from './ui';

const STAR = 'M12 2.6l2.85 5.95 6.5.75-4.8 4.45 1.3 6.45L12 16.95 6.15 20.2l1.3-6.45-4.8-4.45 6.5-.75z';

function Star({ size, fill }: { size: number; fill: 0 | 0.5 | 1 }) {
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} viewBox="0 0 24 24" style={{ position: 'absolute' }}>
        <Path d={STAR} fill={fill === 1 ? color.mustard : 'none'} stroke={fill ? color.mustard : color.lineStrong} strokeWidth={1.6} strokeLinejoin="round" />
      </Svg>
      {fill === 0.5 && (
        <View style={{ position: 'absolute', left: 0, top: 0, width: size / 2, height: size, overflow: 'hidden' }}>
          <Svg width={size} height={size} viewBox="0 0 24 24">
            <Path d={STAR} fill={color.mustard} stroke={color.mustard} strokeWidth={1.6} strokeLinejoin="round" />
          </Svg>
        </View>
      )}
    </View>
  );
}

/** Five stars. Tap the left half of a star for a half score, the right half for a whole one. */
export function StarRating({ value, onChange, size = 48, gap = 8 }: { value?: number; onChange: (v: number) => void; size?: number; gap?: number }) {
  return (
    <View accessibilityRole="adjustable" accessibilityLabel={value ? `${value} out of 5 stars` : 'No score yet'} style={{ flexDirection: 'row', gap }}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = value == null ? 0 : value >= n ? 1 : value >= n - 0.5 ? 0.5 : 0;
        return (
          <View key={n} style={{ width: size, height: size }}>
            <Star size={size} fill={fill} />
            <View style={{ position: 'absolute', inset: 0, flexDirection: 'row' } as object}>
              <Tap haptic hitSlop={0} onPress={() => onChange(n - 0.5)} accessibilityLabel={`${n - 0.5} out of 5`} style={{ flex: 1 }}>{null}</Tap>
              <Tap haptic hitSlop={0} onPress={() => onChange(n)} accessibilityLabel={`${n} out of 5`} style={{ flex: 1 }}>{null}</Tap>
            </View>
          </View>
        );
      })}
    </View>
  );
}
