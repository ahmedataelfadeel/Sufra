import { View } from 'react-native';

import { useStore } from '../data/store';
import { color } from '../theme';
import { Icon } from './Icon';
import { PlaceThumb } from './PlaceSheet';

/**
 * A square of up to four places from a list, one tile per place (a real photo where someone
 * took one, otherwise a drawn plate). Fewer places, fewer tiles; nothing is repeated to fill.
 */
export function Mosaic({ placeIds, size }: { placeIds: string[]; size: number }) {
  const { restaurant } = useStore();
  const places = placeIds.slice(0, 4).map(restaurant).filter(Boolean);
  const g = 3;
  if (places.length === 0)
    return (
      <View style={{ width: size, height: size, borderRadius: 10, backgroundColor: color.sunken, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="plus" size={22} color={color.faint} />
      </View>
    );
  if (places.length === 1) return <PlaceThumb place={places[0]} size={size} />;
  const half = (size - g) / 2;
  // 2 → two tall halves; 3 → one tall, two small; 4 → a 2 × 2 grid.
  return (
    <View style={{ width: size, height: size, flexDirection: 'row', gap: g, borderRadius: 10, overflow: 'hidden' }}>
      <View style={{ gap: g }}>
        {places.length === 4 ? (
          <>
            <PlaceThumb place={places[0]} size={half} rounded={0} />
            <PlaceThumb place={places[2]} size={half} rounded={0} />
          </>
        ) : (
          <Tall place={places[0]} w={half} h={size} />
        )}
      </View>
      <View style={{ gap: g }}>
        {places.length === 2 ? (
          <Tall place={places[1]} w={half} h={size} />
        ) : (
          <>
            <PlaceThumb place={places[1]} size={half} rounded={0} />
            <PlaceThumb place={places[places.length === 4 ? 3 : 2]} size={half} rounded={0} />
          </>
        )}
      </View>
    </View>
  );
}

function Tall({ place, w, h }: { place: NonNullable<ReturnType<ReturnType<typeof useStore>['restaurant']>>; w: number; h: number }) {
  return (
    <View style={{ width: w, height: h, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <PlaceThumb place={place} size={h} rounded={0} />
    </View>
  );
}
