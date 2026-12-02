import { router } from 'expo-router';
import { View } from 'react-native';

import { useStore } from '../data/store';
import { color, font, space } from '../theme';
import { sectionTitle } from './Header';
import { Icon } from './Icon';
import { Photo, T, Tap } from './ui';

/** Photos you took that aren't posted yet. The score is yours to give, so nothing is posted for you. */
const DRAFTS = [
  { photo: 'own:hiho-double', placeId: 'r_hiho', dish: 'HiHo double' },
  { photo: 'own:banadir-mixed-plate', placeId: 'r_banadir', dish: 'Mixed plate' },
];

export function PendingReviews({ style }: { style?: object }) {
  const { ratings, me, restaurant } = useStore();
  const left = DRAFTS.filter((d) => !ratings.some((r) => r.userId === me.id && r.photoUri === d.photo));
  if (!left.length) return null;
  return (
    <View style={[{ gap: 10 }, style]}>
      <T style={sectionTitle}>Your photos, ready to post</T>
      {left.map((d) => {
        const place = restaurant(d.placeId);
        return (
          <Tap key={d.photo} onPress={() => router.push({ pathname: '/rate', params: { id: d.placeId, photo: d.photo, dish: d.dish } })} accessibilityLabel={`Score your ${d.dish} from ${place.name} and post it`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, borderRadius: 12, backgroundColor: color.mustardTint, borderWidth: 1, borderColor: color.mustard }}>
            <Photo uri={d.photo} width={64} height={64} alt={`${d.dish} at ${place.name}`} rounded={8} />
            <View style={{ flex: 1 }}>
              <T numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 16 }}>{d.dish} · {place.name}</T>
              <T style={{ fontSize: 14, color: color.inkSoft, marginTop: 2 }}>Give it a score to post your review</T>
            </View>
            <Icon name="chevronRight" size={20} strokeWidth={1.7} />
          </Tap>
        );
      })}
    </View>
  );
}
