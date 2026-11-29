import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { RecapBanner } from '../../components/RecapBanner';
import { recapSeason } from '../../data/recap';
import { PlateArt } from '../../components/PlateArt';
import { AvatarStack, Divider, Score, Segmented, T, Tap } from '../../components/ui';
import { useStore } from '../../data/store';
import { color, font, radius, space } from '../../theme';

type Scope = 'friends' | 'everyone';

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me, restaurant, user } = useStore();
  const [scope, setScope] = useState<Scope>('friends');

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  // "3 friends rated Sunset Fried Chicken": places several friends hit this week.
  const buzzing = useMemo(() => {
    const weekAgo = Date.now() - 7 * 864e5;
    const by = new Map<string, { ids: Set<string>; sum: number; n: number }>();
    for (const r of ratings) {
      if (!isFriend(r.userId) || new Date(r.createdAt).getTime() < weekAgo) continue;
      const e = by.get(r.restaurantId) ?? { ids: new Set(), sum: 0, n: 0 };
      e.ids.add(r.userId);
      e.sum += r.score;
      e.n++;
      by.set(r.restaurantId, e);
    }
    return [...by.entries()]
      .map(([id, e]) => ({ place: restaurant(id), friends: [...e.ids].map(user), avg: e.sum / e.n }))
      .sort((a, b) => b.friends.length - a.friends.length || b.avg - a.avg)
      .slice(0, 6);
  }, [ratings, isFriend, restaurant, user]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        renderItem={({ item, index }) => <FeedCard rating={item} showArt={index % 3 === 0} />}
        ItemSeparatorComponent={() => <Divider inset={space.lg + 36 + space.md} />}
        contentContainerStyle={{ paddingBottom: space.xxxl }}
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: space.lg, gap: space.sm }}>
              <T style={{ fontFamily: font.displayBold, fontSize: 32, letterSpacing: -0.8, color: color.maroon }}>Sufra</T>
              <T style={{ fontSize: 18, color: color.ochre }}>سفرة</T>
            </View>

            {recapSeason() && <RecapBanner style={{ marginHorizontal: space.lg, marginTop: space.lg }} />}

            {scope === 'friends' && buzzing.length > 0 && (
              <View style={{ marginTop: space.lg }}>
                <T v="eyebrow" style={{ paddingHorizontal: space.lg, marginBottom: space.sm }}>
                  Your friends this week
                </T>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: space.lg, gap: space.md }}>
                  {buzzing.map(({ place, friends, avg }) => (
                    <Tap key={place.id} onPress={() => router.push(`/restaurant/${place.id}`)}>
                      <View style={{ width: 196, backgroundColor: color.card, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, overflow: 'hidden' }}>
                        <PlateArt place={place} width={196} height={92} />
                        <View style={{ padding: space.md }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                            <View style={{ flex: 1 }}>
                              <T v="bodyStrong" numberOfLines={1}>
                                {place.name}
                              </T>
                              <T v="caption" numberOfLines={1}>
                                {place.cuisine}
                              </T>
                            </View>
                            <Score value={avg} size="sm" />
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.sm }}>
                            <AvatarStack users={friends} size={18} />
                            <T v="caption" numberOfLines={1} style={{ flex: 1 }}>
                              {friends.length === 1 ? `${friends[0].name.split(' ')[0]} went` : `${friends.length} friends went`}
                            </T>
                          </View>
                        </View>
                      </View>
                    </Tap>
                  ))}
                </ScrollView>
              </View>
            )}

            <View style={{ paddingHorizontal: space.lg, marginTop: space.lg, borderBottomWidth: 1, borderBottomColor: color.line }}>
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
