import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon, type IconName } from '../../components/Icon';
import { Photo, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { useMyRecap } from '../../data/useRecap';
import { color, font, radius, space } from '../../theme';

type Scope = 'friends' | 'everyone';
const PAD = 20;
const CARD_W = 148;

const QUICK: { label: string; icon: IconName; go: () => void }[] = [
  { label: 'Near me', icon: 'navigate', go: () => router.push('/explore') },
  { label: 'Trending', icon: 'trend', go: () => router.push({ pathname: '/friends', params: { scope: 'all' } }) },
  { label: 'Want to try', icon: 'bookmark', go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
];

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me, wantToTry, restaurant } = useStore();
  const recap = useMyRecap();
  const [scope, setScope] = useState<Scope>('friends');
  const [panel, setPanel] = useState<'bell' | 'menu' | 'filter' | null>(null);
  const toggle = (p: NonNullable<typeof panel>) => setPanel((x) => (x === p ? null : p));

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  const mine = ratings.filter((r) => r.userId === me.id);
  const want = wantToTry[me.id] ?? [];
  const firstPhoto = (ids: string[]) => ratings.find((r) => ids.includes(r.restaurantId) && r.photoUri)?.photoUri;
  const lists = [
    recap && { key: 'recap', title: `Your ${recap.monthName}`, sub: `${recap.places} spots · ${recap.cuisines.length} cuisines`, photo: firstPhoto(recap.ratings.map((r) => r.restaurantId)), go: () => router.push('/recap') },
    { key: 'been', title: 'Been', sub: `${new Set(mine.map((r) => r.restaurantId)).size} spots ranked`, photo: firstPhoto(mine.map((r) => r.restaurantId)), go: () => router.push({ pathname: '/lists', params: { tab: 'been' } }) },
    { key: 'want', title: 'Want to try', sub: `${want.length} saved`, photo: firstPhoto(want), go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
    { key: 'board', title: 'Leaderboard', sub: 'You and your friends', photo: undefined, go: () => router.push({ pathname: '/lists', params: { tab: 'board' } }) },
  ].filter(Boolean) as { key: string; title: string; sub: string; photo?: string; go: () => void }[];
  void restaurant;

  const Popover = ({ children, right, top }: { children: React.ReactNode; right: number; top: number }) => (
    <View style={{ position: 'absolute', top, right, minWidth: 220, maxWidth: 260, paddingVertical: space.xs, borderRadius: radius.md, borderWidth: 1, borderColor: color.line, backgroundColor: color.white, zIndex: 10 }}>{children}</View>
  );
  const MenuItem = ({ label, go }: { label: string; go: () => void }) => (
    <Tap onPress={() => { setPanel(null); go(); }} style={{ height: 44, paddingHorizontal: space.lg, justifyContent: 'center' }}>
      <T style={{ fontSize: 15 }}>{label}</T>
    </Tap>
  );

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
            {/* 1. Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52, zIndex: 3 }}>
              <Wordmark />
              <View style={{ flex: 1 }} />
              <Tap onPress={() => toggle('bell')} accessibilityLabel="Notifications" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="bell" size={22} color={color.ink} />
              </Tap>
              <Tap onPress={() => toggle('menu')} accessibilityLabel="Menu" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="menu" size={22} color={color.ink} />
              </Tap>
            </View>

            {/* 2. Search */}
            <Tap onPress={() => router.push({ pathname: '/explore', params: { focus: String(Date.now()) } })} accessibilityLabel="Search a spot, dish or friend" style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 44, marginHorizontal: PAD, marginTop: space.sm, paddingHorizontal: space.md, borderRadius: 12, backgroundColor: color.sunken }}>
              <Icon name="search" size={18} color={color.inkSoft} />
              <T style={{ fontSize: 15, color: color.inkSoft }}>Search a spot, dish or friend</T>
            </Tap>

            {/* 3. Quick actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
              {QUICK.map((q) => (
                <Tap key={q.label} haptic onPress={q.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 14, borderRadius: 999, backgroundColor: color.maroon }}>
                  <Icon name={q.icon} size={15} color={color.white} strokeWidth={2} />
                  <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.white }}>{q.label}</T>
                </Tap>
              ))}
            </ScrollView>

            {/* 4. Your lists */}
            <Section title="Your lists" action="See all" onAction={() => router.push('/lists')} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={CARD_W + 12} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: PAD, gap: 12 }}>
              {lists.map((l) => (
                <Tap key={l.key} onPress={l.go} accessibilityLabel={`${l.title}, ${l.sub}`} style={{ width: CARD_W }}>
                  <Photo uri={l.photo} width={CARD_W} height={112} alt={l.title} />
                  <T numberOfLines={1} style={{ marginTop: 8, fontFamily: font.bold, fontSize: 15, lineHeight: 20 }}>{l.title}</T>
                  <T numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>{l.sub}</T>
                </Tap>
              ))}
            </ScrollView>

            {/* 5. Your feed */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: PAD + 4, marginBottom: space.xs, zIndex: 2 }}>
              <T v="title" style={{ flex: 1 }}>Your feed</T>
              <Tap onPress={() => toggle('filter')} accessibilityLabel={`Showing ${scope === 'friends' ? 'friends' : 'everyone'}. Change`} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 36, paddingHorizontal: 14, borderRadius: 999, borderWidth: 1, borderColor: color.line }}>
                <T style={{ fontFamily: font.semibold, fontSize: 14 }}>{scope === 'friends' ? 'Friends' : 'Everyone'}</T>
                <T style={{ fontSize: 11, color: color.inkSoft }}>▾</T>
              </Tap>
            </View>
            {panel === 'filter' && (
              <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginTop: space.xs }}>
                {(['friends', 'everyone'] as const).map((k) => (
                  <Tap key={k} onPress={() => { setScope(k); setPanel(null); }} accessibilityLabel={`Show ${k}`} style={{ height: 36, paddingHorizontal: 14, justifyContent: 'center', borderRadius: 999, backgroundColor: scope === k ? color.ink : color.sunken }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 14, color: scope === k ? color.white : color.ink }}>{k === 'friends' ? 'Friends' : 'Everyone'}</T>
                  </Tap>
                ))}
              </View>
            )}
          </View>
        }
      />
              {panel === 'bell' && (
                <Popover top={insets.top + space.sm + 50} right={PAD + 30}>
                  <T v="small" style={{ padding: space.md }}>You’re all caught up. Likes and comments on your posts will show here.</T>
                </Popover>
              )}
              {panel === 'menu' && (
                <Popover top={insets.top + space.sm + 50} right={PAD - 4}>
                  <MenuItem label="Your halal standard" go={() => router.push({ pathname: '/welcome', params: { edit: '1' } })} />
                  {recap && <MenuItem label={`Your ${recap.monthName} recap`} go={() => router.push('/recap')} />}
                  <MenuItem label="Your profile" go={() => router.push('/me')} />
                </Popover>
              )}
    </View>
  );
}

function Section({ title, action, onAction }: { title: string; action: string; onAction: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: PAD + 4, marginBottom: 4 }}>
      <T v="title" style={{ flex: 1 }}>{title}</T>
      <Tap onPress={onAction} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}>
        <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>{action}</T>
      </Tap>
    </View>
  );
}
