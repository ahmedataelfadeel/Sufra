import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon } from '../../components/Icon';
import { RecapBanner } from '../../components/RecapBanner';
import { AvatarStack, Photo, Score, Segmented, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { recapSeason } from '../../data/recap';
import { useStore } from '../../data/store';
import { useBuzzing } from '../../data/useBuzzing';
import { color, font, space } from '../../theme';

type Scope = 'friends' | 'everyone';
const PAD = 20;

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me } = useStore();
  const [scope, setScope] = useState<Scope>('friends');
  const [bell, setBell] = useState(false);
  const buzzing = useBuzzing();

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <FeedCard rating={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, marginHorizontal: PAD, backgroundColor: color.line }} />}
        contentContainerStyle={{ paddingBottom: space.xxxl }}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52, zIndex: 2 }}>
              <Wordmark />
              <View style={{ flex: 1 }} />
              <Tap onPress={() => setBell((v) => !v)} accessibilityLabel="Notifications" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center', borderRadius: 22 }}>
                <Icon name="bell" size={22} color={color.ink} />
              </Tap>
              {bell && (
                <View style={{ position: 'absolute', top: 50, right: PAD, width: 224, padding: space.md, borderRadius: 14, borderWidth: 1, borderColor: color.line, backgroundColor: color.white }}>
                  <T v="small">You’re all caught up. Likes and comments on your posts will show here.</T>
                </View>
              )}
            </View>

            {recapSeason() && <RecapBanner style={{ marginHorizontal: PAD, marginTop: space.sm }} />}

            {scope === 'friends' && buzzing.length > 0 && (
              <View style={{ marginTop: PAD }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD }}>
                  <T v="title" style={{ flex: 1 }}>
                    Where friends ate this week
                  </T>
                  <Tap onPress={() => router.push('/friends')} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>See all</T>
                  </Tap>
                </View>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={196 + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: PAD, gap: 12, paddingTop: 4 }}>
                  {buzzing.map(({ place, friends, avg, photo }) => (
                    <Tap key={place.id} onPress={() => router.push(`/restaurant/${place.id}`)} style={{ width: 196 }}>
                      <View>
                        <Photo uri={photo} width={196} height={132} alt={`Food at ${place.name}`} />
                        <View style={{ position: 'absolute', top: 8, right: 8 }}>
                          <Score value={avg} size="sm" />
                        </View>
                      </View>
                      <T numberOfLines={1} style={{ marginTop: 8, fontFamily: font.bold, fontSize: 15, lineHeight: 20 }}>
                        {place.name}
                      </T>
                      <T numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>
                        {place.cuisine} · {place.neighborhood}
                      </T>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
                        <AvatarStack users={friends} size={20} />
                        <T style={{ fontSize: 13, color: color.inkSoft }}>
                          {friends.length} {friends.length === 1 ? 'friend' : 'friends'}
                        </T>
                      </View>
                    </Tap>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={{ paddingHorizontal: PAD, marginTop: PAD, borderBottomWidth: 1, borderBottomColor: color.line }}>
              <Segmented
                value={scope}
                onChange={setScope}
                options={[
                  { key: 'friends', label: 'Friends' },
                  { key: 'everyone', label: 'Everyone' },
                ]}
              />
            </View>
          </View>
        }
      />
    </View>
  );
}
