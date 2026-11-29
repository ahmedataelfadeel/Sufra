import { router } from 'expo-router';
import { View, useWindowDimensions } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, scoreTone } from '../theme';
import { T, Tap } from './ui';

// react-native-maps has no web build. On web we draw a schematic map so the
// screen still works in a browser preview. Phones get the real map.
export function PlacesMap({ places }: { places: Restaurant[] }) {
  const { stats } = useStore();
  const { width } = useWindowDimensions();
  const h = 520;
  const bounds = { minLat: 33.99, maxLat: 34.08, minLng: -118.46, maxLng: -118.22 };
  const x = (lng: number) => ((lng - bounds.minLng) / (bounds.maxLng - bounds.minLng)) * width;
  const y = (lat: number) => (1 - (lat - bounds.minLat) / (bounds.maxLat - bounds.minLat)) * h;

  return (
    <View style={{ flex: 1, backgroundColor: '#EFE8DC' }}>
      <Svg width={width} height={h} style={{ position: 'absolute' }}>
        <Rect width={width} height={h} fill="#EFE8DC" />
        {Array.from({ length: 14 }, (_, i) => (
          <Path key={`a${i}`} d={`M${(i * width) / 13} 0V${h}`} stroke="#E3DACB" strokeWidth={i % 4 === 0 ? 4 : 1.5} />
        ))}
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={`b${i}`} d={`M0 ${(i * h) / 11}H${width}`} stroke="#E3DACB" strokeWidth={i % 3 === 0 ? 4 : 1.5} />
        ))}
        <Path d={`M0 ${y(34.03)} L${width} ${y(34.035)}`} stroke="#DCCFBC" strokeWidth={9} />
        <Circle cx={x(CAMPUS.lng)} cy={y(CAMPUS.lat)} r={7} fill={color.ink} />
      </Svg>
      <View style={{ position: 'absolute', left: x(CAMPUS.lng) + 10, top: y(CAMPUS.lat) - 8 }}>
        <T v="caption" style={{ color: color.ink }}>You</T>
      </View>
      {places.map((p) => {
        const s = stats(p.id).avg;
        const solid = scoreTone(s).bg === color.maroon;
        return (
          <Tap key={p.id} onPress={() => router.push(`/restaurant/${p.id}`)} style={{ position: 'absolute', left: x(p.lng) - 18, top: y(p.lat) - 30 }}>
            <View style={{ alignItems: 'center' }}>
              <View style={{ paddingHorizontal: 7, height: 24, borderRadius: 12, backgroundColor: solid ? color.maroon : color.card, borderWidth: 1.5, borderColor: color.maroon, justifyContent: 'center' }}>
                <T v="caption" style={{ fontWeight: '700', color: solid ? color.white : color.maroon }}>{s.toFixed(1)}</T>
              </View>
              <View style={{ width: 2, height: 6, backgroundColor: color.maroon }} />
            </View>
          </Tap>
        );
      })}
    </View>
  );
}
