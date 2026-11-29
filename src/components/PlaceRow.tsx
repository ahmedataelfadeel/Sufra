import { router } from 'expo-router';
import { View } from 'react-native';

import { fmtMiles, milesFrom, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, space } from '../theme';
import { Avatar, AvatarStack, Score, T, Tap, dot, priceLabel } from './ui';

/**
 * A ranked row: position, name, the facts that matter, and the score on the
 * right. Used for search results, your lists and other people's lists.
 */
export function PlaceRow({
  place,
  rank,
  score,
  subtitle,
  showFriends = true,
}: {
  place: Restaurant;
  rank?: number;
  score?: number;
  subtitle?: string;
  showFriends?: boolean;
}) {
  const { stats, user } = useStore();
  const st = stats(place.id);
  const value = score ?? st.avg;
  const friends = st.friendIds.map(user);

  return (
    <Tap onPress={() => router.push(`/restaurant/${place.id}`)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.lg, paddingVertical: 14, gap: space.md }}>
        {rank != null && (
          <T
            style={{
              width: 22,
              fontFamily: font.display,
              fontSize: 17,
              color: rank <= 3 ? color.maroon : color.faint,
              textAlign: 'center',
              fontVariant: ['tabular-nums'],
            }}
          >
            {rank}
          </T>
        )}
        <View style={{ flex: 1 }}>
          <T v="heading" numberOfLines={1}>
            {place.name}
          </T>
          <T v="small" numberOfLines={1} style={{ marginTop: 2 }}>
            {subtitle ?? dot(place.cuisine, priceLabel(place.price), place.neighborhood, `${fmtMiles(milesFrom(place))}`)}
          </T>
          {showFriends && friends.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
              {friends.length === 1 ? <Avatar user={friends[0]} size={18} /> : <AvatarStack users={friends} size={18} />}
              <T v="caption">
                {friends.length === 1 ? `${friends[0].name.split(' ')[0]} has been` : `${friends.length} friends have been`}
              </T>
            </View>
          )}
        </View>
        {value > 0 ? <Score value={value} size="sm" /> : <T v="caption">New</T>}
      </View>
    </Tap>
  );
}
