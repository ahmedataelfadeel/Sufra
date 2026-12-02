import { router } from 'expo-router';
import { View } from 'react-native';

import { fmtMiles, milesFrom, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, PAD, radius, space } from '../theme';
import { Icon } from './Icon';
import { Photo, Score, T, Tap } from './ui';

/** Preview card for a tapped map pin: tap it to open the restaurant page. */
export function PinCard({ place, onClose }: { place: Restaurant; onClose: () => void }) {
  const { stats, ratings } = useStore();
  const st = stats(place.id);
  const photo = ratings.find((r) => r.restaurantId === place.id && r.photoUri)?.photoUri;
  return (
    <View style={{ position: 'absolute', zIndex: 50, elevation: 6, left: PAD, right: PAD, bottom: PAD, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.white }}>
      <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.sm, paddingRight: 44 }}>
        <Photo uri={photo} width={64} height={64} alt={place.name} />
        <View style={{ flex: 1 }}>
          <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16 }}>{place.name}</T>
          <T numberOfLines={1} style={{ fontSize: 13, color: color.inkSoft }}>
            {place.cuisine} · {place.neighborhood} · {fmtMiles(milesFrom(place))}
          </T>
          <T style={{ marginTop: 2, fontFamily: font.semibold, fontSize: 13, color: color.maroon }}>Open restaurant</T>
        </View>
        {st.count > 0 && <Score value={st.avg} size="sm" />}
      </Tap>
      <Tap onPress={onClose} accessibilityLabel="Close preview" style={{ position: 'absolute', top: 0, right: 0, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="close" size={18} color={color.inkSoft} />
      </Tap>
    </View>
  );
}

/**
 * A map marker: the COMMUNITY score in a rounded bubble with a point, rust outline on ivory;
 * rust fill with white text when selected. Places nobody has rated are a small rust dot.
 */
export function Pin({ score, active }: { score?: number; active?: boolean }) {
  if (score == null)
    return <View style={{ width: active ? 18 : 14, height: active ? 18 : 14, borderRadius: 9, backgroundColor: active ? color.maroon : color.paper, borderWidth: 2, borderColor: color.maroon }} />;
  const bg = active ? color.maroon : color.paper;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ minWidth: 40, height: 32, paddingHorizontal: 7, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: bg, borderWidth: 1.5, borderColor: color.maroon, boxShadow: '0 1px 3px rgba(0,0,0,0.18)' } as object}>
        <T style={{ fontFamily: font.bold, fontSize: 14, color: active ? color.white : color.maroon }}>{score.toFixed(1)}</T>
      </View>
      <View style={{ width: 10, height: 10, marginTop: -6, backgroundColor: bg, borderRightWidth: 1.5, borderBottomWidth: 1.5, borderColor: color.maroon, transform: [{ rotate: '45deg' }] }} />
    </View>
  );
}

/** A group of nearby places at this zoom: tap to zoom in. */
export function ClusterPin({ count }: { count: number }) {
  const d = count < 10 ? 34 : count < 100 ? 40 : 46;
  return (
    <View style={{ width: d, height: d, borderRadius: d / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: color.maroon, borderWidth: 3, borderColor: 'rgba(252,250,246,0.9)' }}>
      <T style={{ fontFamily: font.bold, fontSize: 13, color: color.white }}>{count}</T>
    </View>
  );
}
