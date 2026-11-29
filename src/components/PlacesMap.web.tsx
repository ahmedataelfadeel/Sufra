import { router } from 'expo-router';
import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { useAppWidth } from '../layout';
import { color, scoreTier, scoreTone } from '../theme';
import { T, Tap } from './ui';

// react-native-maps has no web build. On web we draw a schematic map so the
// screen still works in a browser preview. Phones get the real map.
export function PlacesMap({ places, center = CAMPUS }: { places: Restaurant[]; center?: { lat: number; lng: number } }) {
  const { stats } = useStore();
  const width = useAppWidth();
  const h = 520;
  const bounds = { minLat: center.lat - 0.12, maxLat: center.lat + 0.12, minLng: center.lng - 0.22, maxLng: center.lng + 0.22 };
  const inView = places.filter((p) => p.lat > bounds.minLat && p.lat < bounds.maxLat && p.lng > bounds.minLng && p.lng < bounds.maxLng).slice(0, 80);
  const x = (lng: number) => ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * width;
  const y = (lat: number) => (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * h;

  return (
    <View style={{ flex: 1, backgroundColor: '#F3F3F3' }}>
      <Svg width={width} height={h} style={{ position: 'absolute' }}>
        <Rect width={width} height={h} fill="#F3F3F3" />
        {Array.from({ length: 14 }, (_, i) => (
          <Path key={`a${i}`} d={`M${(i * width) / 13} 0V${h}`} stroke="#E6E6E6" strokeWidth={i % 4 === 0 ? 4 : 1.5} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={`b${i}`} d={`M0 ${(i * h) / 11}H${width}`} stroke="#E6E6E6" strokeWidth={i % 3 === 0 ? 4 : 1.5} />
        ))}
        <Path d={`M0 ${y(34.03)} L${width} ${y(34.035)}`} stroke="#DADADA" strokeWidth={9} />
        <Circle cx={x(center.lng)} cy={y(center.lat)} r={7} fill={color.ink} />
      </Svg>
      <View style={{ position: 'absolute', left: x(center.lng) + 10, top: y(center.lat) - 8 }}>
        <T v="caption" style={{ color: color.ink }}>{center === CAMPUS ? 'You' : 'Center'}</T>
      </View>
      {inView.map((p) => {
        const st = stats(p.id);
        const s = st.avg;
        const solid = st.count > 0 && scoreTier(s) === 'great';
        return (
          <Tap key={p.id} onPress={() => router.push(`/restaurant/${p.id}`)} style={{ position: 'absolute', left: x(p.lng) - 18, top: y(p.lat) - 30 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ paddingHorizontal: 8, height: 24, borderRadius: 12, backgroundColor: solid ? color.maroon : color.card, borderWidth: 1.5, borderColor: color.maroon, justifyContent: 'center' }}>
                <T v="caption" style={{ fontWeight: '700', color: solid ? color.white : color.maroon }}>{st.count ? s.toFixed(1) : '•'}</T>
              </View>
              <View style={{ width: 2, height: 6, backgroundColor: color.maroon }} />
            </View>
          </Tap>
        );
      })}
    </View>
  );
}
