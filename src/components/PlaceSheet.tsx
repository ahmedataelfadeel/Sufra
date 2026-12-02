import { router } from 'expo-router';
import { View } from 'react-native';

import { dishFor } from '../data/dishes';
import { fmtMiles, milesFrom, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, space } from '../theme';
import { DishArt } from './DishArt';
import { Icon } from './Icon';
import { Photo, T, Tap } from './ui';

/** A place's thumbnail: a real photo someone took there, otherwise a drawn plate on a neutral tile. */
export function PlaceThumb({ place, size, rounded = 10 }: { place: Restaurant; size: number; rounded?: number }) {
  const { ratings } = useStore();
  const shot = ratings.find((r) => r.restaurantId === place.id && r.photoUri);
  if (shot?.photoUri) return <Photo uri={shot.photoUri} width={size} height={size} alt={`${shot.dish ?? 'Food'} at ${place.name}`} rounded={rounded} />;
  const kind = dishFor(undefined, place.motif);
  return (
    <View accessibilityLabel={`${place.name}, no photo yet`} style={{ width: size, height: size, borderRadius: rounded, overflow: 'hidden', backgroundColor: color.sunken, alignItems: 'center', justifyContent: 'center' }}>
      {kind ? <DishArt kind={kind} seed={place.id} size={size * 1.25} /> : <Icon name="pin" size={size * 0.3} color={color.faint} />}
    </View>
  );
}

/** Community score line: "★ 4.7 community · 24 reviews", or "No ratings yet". Never shows a missing score as zero. */
export function CommunityLine({ place }: { place: Restaurant }) {
  const { stats } = useStore();
  const st = stats(place.id);
  if (!st.count) return <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft }}>No ratings yet</T>;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Icon name="star" size={14} color={color.maroon} strokeWidth={2} />
      <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft }}>
        <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.ink }}>{st.avg.toFixed(1)}</T> community · {st.count} {st.count === 1 ? 'review' : 'reviews'}
      </T>
    </View>
  );
}

/** The bottom sheet for the selected map marker. */
export function PlaceSheet({ place, from }: { place: Restaurant; from: { lat: number; lng: number } }) {
  const { wantToTry, me, toggleWant } = useStore();
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  return (
    <View style={{ backgroundColor: color.paper, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 16, paddingTop: 8, paddingBottom: 14, boxShadow: '0 -2px 12px rgba(0,0,0,0.08)' } as object}>
      <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: color.lineStrong, marginBottom: 12 }} />
      <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`} style={{ flexDirection: 'row', gap: 14 }}>
        <PlaceThumb place={place} size={92} />
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <T numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 21, lineHeight: 25, letterSpacing: -0.3 }}>{place.name}</T>
          <T numberOfLines={1} style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>
            {place.cuisine} · {fmtMiles(milesFrom(place, from))}
          </T>
          <CommunityLine place={place} />
        </View>
      </Tap>
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 14 }}>
        <Tap haptic onPress={() => toggleWant(place.id)} accessibilityLabel={saved ? `Saved ${place.name}. Tap to remove` : `Save ${place.name} to want to try`} style={{ flex: 1, height: 46, borderRadius: 10, borderWidth: 1.5, borderColor: color.maroon, backgroundColor: saved ? color.mustardTint : color.paper, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={18} color={color.maroon} strokeWidth={1.8} />
          <T style={{ fontFamily: font.semibold, fontSize: 16, color: color.maroon }}>{saved ? 'Saved' : 'Want to try'}</T>
        </Tap>
        <Tap haptic onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`View ${place.name}`} style={{ flex: 1, height: 46, borderRadius: 10, backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <T style={{ fontFamily: font.semibold, fontSize: 16, color: color.white }}>View spot</T>
          <Icon name="arrowRight" size={18} color={color.white} strokeWidth={1.9} />
        </Tap>
      </View>
    </View>
  );
}
