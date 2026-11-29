import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon, type IconName } from '../../components/Icon';
import { SectionHead } from '../../components/SectionHead';
import { Photo, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { useMyRecap } from '../../data/useRecap';
import { color, font, PAD, radius, space } from '../../theme';

type Scope = 'friends' | 'everyone';
const CARD_W = 158;
const CARD_H = 118;

const QUICK: { label: string; icon: IconName; go: () => void }[] = [
  { label: 'Near me', icon: 'navigate', go: () => router.push({ pathname: '/explore', params: { view: 'list' } }) },
  { label: 'Trending', icon: 'trend', go: () => router.push({ pathname: '/friends', params: { scope: 'all' } }) },
  { label: 'Want to try', icon: 'bookmark', go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
  { label: 'Open now', icon: 'clock', go: () => router.push({ pathname: '/explore', params: { view: 'list', open: '1' } }) },
];

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me, wantToTry, user, restaurant } = useStore();
  const recap = useMyRecap();
  const [scope, setScope] = useState<Scope>('friends');
  const [panel, setPanel] = useState<'bell' | 'menu' | 'filter' | null>(null);
  const [seen, setSeen] = useState(false);
  const toggle = (p: NonNullable<typeof panel>) => setPanel((x) => (x === p ? null : p));

  const items = useMemo(() => {
    const list = scope === 'friends' ? ratings.filter((r) => isFriend(r.userId) || r.userId === me.id) : ratings;
    return [...list].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [ratings, scope, isFriend, me.id]);

  // Notifications: likes and comments other people left on your posts.
  const notes = useMemo(() => {
    const out: { key: string; text: string; ratingId: string }[] = [];
    for (const r of ratings.filter((x) => x.userId === me.id)) {
      const place = restaurant(r.restaurantId)?.name ?? 'a spot';
      for (const c of r.comments) if (c.userId !== me.id) out.push({ key: c.id, text: `${user(c.userId).name.split(' ')[0]} commented on ${place}: “${c.body}”`, ratingId: r.id });
      for (const l of r.likes) if (l !== me.id) out.push({ key: `${r.id}-${l}`, text: `${user(l).name.split(' ')[0]} liked your ${place} post`, ratingId: r.id });
    }
    return out;
  }, [ratings, me.id, user, restaurant]);
  const badge = seen ? 0 : notes.length;

  const mine = ratings.filter((r) => r.userId === me.id);
  const want = wantToTry[me.id] ?? [];
  const firstPhoto = (ids: string[]) => ratings.find((r) => ids.includes(r.restaurantId) && r.photoUri)?.photoUri;
  const lists = [
    recap && { key: 'recap', title: `Your ${recap.monthName}`, sub: `${recap.places} spots · ${recap.cuisines.length} cuisines`, photo: firstPhoto(recap.ratings.map((r) => r.restaurantId)), go: () => router.push('/recap') },
    { key: 'been', title: 'Been', sub: `${new Set(mine.map((r) => r.restaurantId)).size} spots ranked`, photo: firstPhoto(mine.map((r) => r.restaurantId)), go: () => router.push({ pathname: '/lists', params: { tab: 'been' } }) },
    { key: 'want', title: 'Want to try', sub: `${want.length} saved`, photo: firstPhoto(want), go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
    { key: 'board', title: 'Leaderboard', sub: 'You and your friends', photo: undefined, go: () => router.push({ pathname: '/lists', params: { tab: 'board' } }) },
  ].filter(Boolean) as { key: string; title: string; sub: string; photo?: string; go: () => void }[];

  const top = insets.top + space.sm + 50;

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
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 50 }}>
              <Wordmark />
              <View style={{ flex: 1 }} />
              <Tap
                onPress={() => {
                  toggle('bell');
                  setSeen(true);
                }}
                accessibilityLabel={badge ? `Notifications, ${badge} new` : 'Notifications'}
                style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="bell" size={22} color={color.ink} strokeWidth={1.6} />
                {badge > 0 && (
                  <View style={{ position: 'absolute', top: 6, right: 5, minWidth: 17, height: 17, paddingHorizontal: 4, borderRadius: 9, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: color.white }}>
                    <T style={{ fontFamily: font.bold, fontSize: 10, lineHeight: 12, color: color.white }}>{badge > 9 ? '9+' : badge}</T>
                  </View>
                )}
              </Tap>
              <Tap onPress={() => toggle('menu')} accessibilityLabel="Menu" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="menu" size={22} color={color.ink} strokeWidth={1.6} />
              </Tap>
            </View>

            {/* 2. Search */}
            <Tap
              onPress={() => router.push({ pathname: '/explore', params: { view: 'list', focus: String(Date.now()) } })}
              accessibilityLabel="Search a spot, dish or friend"
              style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 40, marginHorizontal: PAD, marginTop: space.xs, paddingHorizontal: space.md, borderRadius: radius.md, backgroundColor: color.sunken }}
            >
              <Icon name="search" size={17} color={color.inkSoft} strokeWidth={1.6} />
              <T style={{ fontSize: 15, color: color.inkSoft }}>Search a spot, dish or friend</T>
            </Tap>

            {/* 3. Quick actions */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
              {QUICK.map((q) => (
                <Tap key={q.label} haptic onPress={q.go} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 13, borderRadius: radius.pill, backgroundColor: color.maroon }}>
                  <Icon name={q.icon} size={14} color={color.white} strokeWidth={1.9} />
                  <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.white }}>{q.label}</T>
                </Tap>
              ))}
            </ScrollView>

            {/* 4. Your lists */}
            <SectionHead title="Your lists" right={<Link label="See all" onPress={() => router.push('/lists')} />} />
            <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={CARD_W + 10} decelerationRate="fast" contentContainerStyle={{ paddingHorizontal: PAD, gap: 10 }}>
              {lists.map((l) => (
                <Tap key={l.key} onPress={l.go} accessibilityLabel={`${l.title}, ${l.sub}`} style={{ width: CARD_W, height: CARD_H, borderRadius: radius.md, overflow: 'hidden' }}>
                  <Photo uri={l.photo} width={CARD_W} height={CARD_H} alt={l.title} />
                  <View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 10, paddingVertical: 8, backgroundColor: 'rgba(25,25,25,0.62)' }}>
                    <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 14, lineHeight: 18, color: color.white }}>{l.title}</T>
                    <T numberOfLines={1} style={{ fontSize: 12, lineHeight: 16, color: 'rgba(255,255,255,0.85)' }}>{l.sub}</T>
                  </View>
                </Tap>
              ))}
            </ScrollView>

            {/* 5. Your feed */}
            <SectionHead
              title="Your feed"
              right={
                <Tap onPress={() => toggle('filter')} accessibilityLabel={`Filters: ${scope === 'friends' ? 'friends' : 'everyone'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 34, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong }}>
                  <Icon name="sliders" size={15} color={color.ink} strokeWidth={1.7} />
                  <T style={{ fontFamily: font.semibold, fontSize: 13 }}>Filters</T>
                </Tap>
              }
            />
            {panel === 'filter' && (
              <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginBottom: space.xs }}>
                {(['friends', 'everyone'] as const).map((k) => (
                  <Tap key={k} onPress={() => { setScope(k); setPanel(null); }} accessibilityLabel={`Show ${k}`} style={{ height: 34, paddingHorizontal: 13, justifyContent: 'center', borderRadius: radius.pill, borderWidth: 1, borderColor: scope === k ? color.ink : color.lineStrong, backgroundColor: scope === k ? color.ink : color.white }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 13, color: scope === k ? color.white : color.ink }}>{k === 'friends' ? 'Friends' : 'Everyone'}</T>
                  </Tap>
                ))}
              </View>
            )}
          </View>
        }
      />

      {panel === 'bell' && (
        <Popover top={top} right={PAD + 30}>
          {notes.length === 0 ? (
            <T v="small" style={{ padding: space.md }}>You’re all caught up.</T>
          ) : (
            notes.slice(0, 6).map((n) => (
              <Tap key={n.key} onPress={() => { setPanel(null); router.push(`/post/${n.ratingId}`); }} style={{ paddingHorizontal: space.md, paddingVertical: 10 }}>
                <T numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{n.text}</T>
              </Tap>
            ))
          )}
        </Popover>
      )}
      {panel === 'menu' && (
        <Popover top={top} right={PAD - 4}>
          <MenuItem label="Your halal standard" go={() => { setPanel(null); router.push({ pathname: '/welcome', params: { edit: '1' } }); }} />
          {recap && <MenuItem label={`Your ${recap.monthName} recap`} go={() => { setPanel(null); router.push('/recap'); }} />}
          <MenuItem label="Profile" go={() => { setPanel(null); router.push('/me'); }} />
        </Popover>
      )}
    </View>
  );
}

function Link({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}>
      <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.maroon }}>{label}</T>
    </Tap>
  );
}

function Popover({ children, right, top }: { children: ReactNode; right: number; top: number }) {
  return (
    <View style={{ position: 'absolute', top, right, width: 260, paddingVertical: space.xs, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.white, zIndex: 10 }}>
      {children}
    </View>
  );
}

function MenuItem({ label, go }: { label: string; go: () => void }) {
  return (
    <Tap onPress={go} style={{ height: 44, paddingHorizontal: space.lg, justifyContent: 'center' }}>
      <T style={{ fontSize: 15 }}>{label}</T>
    </Tap>
  );
}
