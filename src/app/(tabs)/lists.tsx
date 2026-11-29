import { router } from 'expo-router';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { PlaceRow } from '../../components/PlaceRow';
import { Avatar, Button, Divider, Segmented, T, Tap } from '../../components/ui';
import { useStore } from '../../data/store';
import { color, font, space } from '../../theme';

type Tab = 'been' | 'want' | 'board';

export default function Lists() {
  const insets = useSafeAreaInsets();
  const { ratings, me, wantToTry, restaurant, follows, user } = useStore();
  const params = useLocalSearchParams<{ tab?: Tab }>();
  const [tab, setTab] = useState<Tab>(params.tab ?? 'been');
  useEffect(() => { if (params.tab) setTab(params.tab); }, [params.tab]);

  const been = useMemo(
    () => ratings.filter((r) => r.userId === me.id).sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt)),
    [ratings, me.id],
  );
  const want = (wantToTry[me.id] ?? []).map(restaurant);

  // Leaderboard among you + the people you follow, by places rated.
  const board = useMemo(() => {
    const circle = [me.id, ...(follows[me.id] ?? [])];
    return circle
      .map((id) => ({ u: user(id), n: new Set(ratings.filter((r) => r.userId === id).map((r) => r.restaurantId)).size }))
      .sort((a, b) => b.n - a.n);
  }, [follows, me.id, ratings, user]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + space.md }}>
      <View style={{ paddingHorizontal: space.lg, borderBottomWidth: 1, borderBottomColor: color.line }}>
        <T v="display">Your lists</T>
        <View style={{ marginTop: space.md }}>
          <Segmented
            value={tab}
            onChange={setTab}
            options={[
              { key: 'been', label: `Been ${been.length}` },
              { key: 'want', label: `Want to try ${want.length}` },
              { key: 'board', label: 'Leaderboard' },
            ]}
          />
        </View>
      </View>

      {tab === 'been' && (
        <FlatList
          data={been}
          keyExtractor={(r) => r.id}
          ItemSeparatorComponent={() => <Divider inset={space.lg + 22 + space.md} />}
          renderItem={({ item, index }) => <PlaceRow place={restaurant(item.restaurantId)} rank={index + 1} score={item.score} showFriends={false} />}
          ListHeaderComponent={
            been.length ? (
              <T v="caption" style={{ paddingHorizontal: space.lg, paddingTop: space.md }}>
                Ranked by your own scores
              </T>
            ) : undefined
          }
          ListEmptyComponent={<Empty title="Nowhere yet" body="Rate a place and it lands here, ranked against everywhere else you’ve been." cta="Rate a place" onPress={() => router.push('/rate')} />}
        />
      )}

      {tab === 'want' && (
        <FlatList
          data={want}
          keyExtractor={(r) => r.id}
          ItemSeparatorComponent={() => <Divider inset={space.lg} />}
          renderItem={({ item }) => <PlaceRow place={item} />}
          ListEmptyComponent={<Empty title="Save places for later" body="Tap the bookmark on a friend’s post and it shows up here." />}
        />
      )}

      {tab === 'board' && (
        <FlatList
          data={board}
          keyExtractor={(r) => r.u.id}
          ItemSeparatorComponent={() => <Divider inset={space.lg + 28 + 40 + space.md * 2} />}
          ListHeaderComponent={
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.md }}>
              <Icon name="trophy" size={16} color={color.ochre} />
              <T v="caption">Most halal spots rated, among people you follow</T>
            </View>
          }
          renderItem={({ item, index }) => {
            const mine = item.u.id === me.id;
            return (
              <Tap onPress={() => router.push(mine ? '/me' : `/user/${item.u.id}`)}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md, backgroundColor: mine ? color.maroonTint : undefined }}>
                  <T style={{ width: 28, fontFamily: font.display, fontSize: 18, color: index < 3 ? color.maroon : color.muted, textAlign: 'center' }}>{index + 1}</T>
                  <Avatar user={item.u} size={40} />
                  <View style={{ flex: 1 }}>
                    <T v="heading">{mine ? 'You' : item.u.name}</T>
                    <T v="caption">@{item.u.handle}</T>
                  </View>
                  <T style={{ fontFamily: font.displayBold, fontSize: 24, color: color.ink }}>{item.n}</T>
                </View>
              </Tap>
            );
          }}
        />
      )}
    </View>
  );
}

function Empty({ title, body, cta, onPress }: { title: string; body: string; cta?: string; onPress?: () => void }) {
  return (
    <View style={{ padding: space.xxl, alignItems: 'center' }}>
      <T v="title">{title}</T>
      <T v="small" style={{ textAlign: 'center', marginTop: space.sm, maxWidth: 280 }}>
        {body}
      </T>
      {cta && onPress ? <Button label={cta} onPress={onPress} style={{ marginTop: space.lg }} /> : null}
    </View>
  );
}
