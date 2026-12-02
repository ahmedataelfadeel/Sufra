import { router } from 'expo-router';
import { View, type StyleProp, type ViewStyle } from 'react-native';

import { dishFor } from '../data/dishes';
import { useStore } from '../data/store';
import { useMyRecap } from '../data/useRecap';
import { color, font } from '../theme';
import { DishArt } from './DishArt';
import { Icon } from './Icon';
import { Photo, T, Tap } from './ui';

/** Shallow rust banner that opens the monthly recap, with this month's top dish cropped on the right. */
export function RecapEntry({ style }: { style?: StyleProp<ViewStyle> }) {
  const recap = useMyRecap();
  const { restaurant } = useStore();
  if (!recap) return null;
  const n = recap.cuisines.length;
  const top = recap.top.rating;
  const kind = dishFor(top.dish, restaurant(top.restaurantId).motif);
  return (
    <Tap
      onPress={() => router.push('/recap')}
      accessibilityLabel={`Your ${recap.monthName} table: ${recap.places} spots, ${n} cuisines. Open your recap`}
      style={[{ height: 88, borderRadius: 12, overflow: 'hidden', backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center' }, style]}
    >
      <View style={{ flex: 1, paddingLeft: 18, paddingRight: 4 }}>
        <T numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7} style={{ fontFamily: font.archivo, fontSize: 21, lineHeight: 26, color: color.mustard }}>{`YOUR ${recap.monthName.toUpperCase()} TABLE`}</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 6 }}>
          <T numberOfLines={1} style={{ fontFamily: font.medium, fontSize: 14, color: color.white }}>
            {recap.places} {recap.places === 1 ? 'spot' : 'spots'}. {n} {n === 1 ? 'cuisine' : 'cuisines'}. Your story.
          </T>
          <Icon name="arrowRight" size={17} color={color.white} strokeWidth={1.9} />
        </View>
      </View>
      <View style={{ width: 92, height: 88 }}>
        {top.photoUri ? (
          <Photo uri={top.photoUri} width={92} height={88} alt={`${top.dish ?? 'Your top plate'}`} rounded={0} />
        ) : kind ? (
          <View style={{ position: 'absolute', left: 6, top: -8, width: 112, height: 112, borderRadius: 56, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 6px rgba(0,0,0,0.25)' }}>
            <DishArt kind={kind} seed={top.id} size={96} />
          </View>
        ) : null}
      </View>
    </Tap>
  );
}
