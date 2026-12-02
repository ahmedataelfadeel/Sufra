import { router } from 'expo-router';
import { sectionTitle, WORDMARK } from '../../components/Header';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon, type IconName } from '../../components/Icon';
import { Avatar, T, Tap } from '../../components/ui';
import { RecapEntry } from '../../components/RecapEntry';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { useMyRecap } from '../../data/useRecap';
import { color, font, PAD, radius, space } from '../../theme';

type Sort = 'newest' | 'top';

// Discovery chips. Each opens the place it names; Nearby is the default way in, so it's marked.
const QUICK: { label: string; icon: IconName; lead?: boolean; go: () => void }[] = [
  { label: 'Nearby', icon: 'navigateFill', lead: true, go: () => router.push({ pathname: '/explore', params: { view: 'list' } }) },
  { label: 'Trending', icon: 'trend', go: () => router.push({ pathname: '/friends', params: { scope: 'all' } }) },
  { label: 'Friends’ picks', icon: 'people', go: () => router.push('/friends') },
  { label: 'Saved', icon: 'bookmark', go: () => router.push('/list/want') },
];

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me, user, restaurant, requests, acceptRequest, declineRequest, friendsOf } = useStore();
  const recap = useMyRecap();
  const [sort, setSort] = useState<Sort>('newest');
  const [panel, setPanel] = useState<'bell' | 'filter' | null>(null);
  const [seen, setSeen] = useState(false);
  const toggle = (p: NonNullable<typeof panel>) => setPanel((x) => (x === p ? null : p));

  const items = useMemo(() => {
    // Friends only: your posts and your friends'. Nobody else's ratings reach your feed.
    const list = ratings.filter((r) => isFriend(r.userId) || r.userId === me.id);
    return [...list].sort((a, b) => (sort === 'top' ? b.score - a.score : 0) || b.createdAt.localeCompare(a.createdAt));
  }, [ratings, sort, isFriend, me.id]);

  // Notifications: likes and comments other people left on your posts.
  const notes = useMemo(() => {
    const out: { key: string; text: string; ratingId: string }[] = [];
    for (const r of ratings.filter((x) => x.userId === me.id)) {
      const place = restaurant(r.restaurantId)?.name ?? 'a spot';
      for (const c of r.comments) if (c.userId !== me.id && isFriend(c.userId)) out.push({ key: c.id, text: `${user(c.userId).name.split(' ')[0]} commented on ${place}: “${c.body}”`, ratingId: r.id });
      for (const l of r.likes) if (l !== me.id && isFriend(l)) out.push({ key: `${r.id}-${l}`, text: `${user(l).name.split(' ')[0]} liked your ${place} post`, ratingId: r.id });
    }
    return out;
  }, [ratings, me.id, user, restaurant, isFriend]);
  const incoming = requests?.incoming ?? [];
  const badge = (seen ? 0 : notes.length) + incoming.length;

  const friendCount = friendsOf(me.id).length;

  const top = insets.top + space.sm + 50;


  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <FeedCard rating={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, backgroundColor: color.line }} />}
        contentContainerStyle={{ paddingBottom: space.xxxl }}
        ListEmptyComponent={
          <View style={{ padding: PAD, gap: space.sm }}>
            <T v="small">Your feed shows posts from you and your friends. Add friends to see where they eat.</T>
            <Link label="Find friends" onPress={() => router.push('/search?tab=people')} />
          </View>
        }
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + space.sm }}>
            {/* 1. Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52 }}>
              <Wordmark size={WORDMARK} />
              <View style={{ flex: 1 }} />
              <Tap
                onPress={() => {
                  toggle('bell');
                  setSeen(true);
                }}
                accessibilityLabel={badge ? `Notifications, ${badge} new` : 'Notifications'}
                style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}
              >
                <Icon name="bell" size={24} color={color.ink} strokeWidth={1.6} />
                {badge > 0 && <View style={{ position: 'absolute', top: 9, right: 10, width: 9, height: 9, borderRadius: 5, backgroundColor: color.maroon, borderWidth: 1.5, borderColor: color.paper }} />}
              </Tap>
            </View>

            {/* 2. Search */}
            <Tap
              onPress={() => router.push('/search')}
              accessibilityLabel="Search a spot, dish or friend"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: PAD, marginTop: space.xs, paddingHorizontal: 14, borderRadius: 10, backgroundColor: color.sunken }}
            >
              <Icon name="search" size={19} color={color.ink} strokeWidth={1.7} />
              <T style={{ fontSize: 16, color: color.inkSoft }}>Search a spot, dish or friend</T>
            </Tap>

            {recap && <RecapEntry style={{ marginHorizontal: PAD, marginTop: space.md }} />}
            <View style={{ height: 1, marginTop: space.md, backgroundColor: color.line }} />
          </View>
        }
      />

      {panel === 'bell' && (
        <Popover top={top} right={PAD - 4}>
          {incoming.map((id) => {
            const who = user(id);
            return (
              <View key={id} style={{ paddingHorizontal: space.md, paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: color.line }}>
                <T style={{ fontSize: 14, lineHeight: 19 }} onPress={() => { setPanel(null); router.push(`/user/${id}`); }}>
                  <T style={{ fontFamily: font.bold, fontSize: 14 }}>{who.name}</T> wants to be friends
                </T>
                <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
                  <Tap onPress={() => acceptRequest(id)} accessibilityLabel={`Accept ${who.name}`} style={{ height: 36, paddingHorizontal: 14, borderRadius: 10, backgroundColor: color.maroon, justifyContent: 'center' }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.white }}>Accept</T>
                  </Tap>
                  <Tap onPress={() => declineRequest(id)} accessibilityLabel={`Decline ${who.name}`} style={{ height: 36, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, justifyContent: 'center' }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 14 }}>Decline</T>
                  </Tap>
                </View>
              </View>
            );
          })}
          {notes.length === 0 && incoming.length === 0 ? (
            <T v="small" style={{ padding: space.md }}>You’re all caught up.</T>
          ) : notes.length === 0 ? null : (
            notes.slice(0, 6).map((n) => (
              <Tap key={n.key} onPress={() => { setPanel(null); router.push(`/post/${n.ratingId}`); }} style={{ paddingHorizontal: space.md, paddingVertical: 10 }}>
                <T numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{n.text}</T>
              </Tap>
            ))
          )}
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
