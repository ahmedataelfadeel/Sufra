import { router } from 'expo-router';
import { sectionTitle, WORDMARK } from '../../components/Header';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon, type IconName } from '../../components/Icon';
import { Mosaic } from '../../components/Mosaic';
import { PendingReviews } from '../../components/PendingReviews';
import { RecapEntry } from '../../components/RecapEntry';
import { Avatar, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { useMyRecap } from '../../data/useRecap';
import { useGuides } from '../../data/guides';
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

  const guides = useGuides();
  const friendCount = friendsOf(me.id).length;

  const top = insets.top + space.sm + 50;


  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <FlatList
        data={items}
        keyExtractor={(r) => r.id}
        renderItem={({ item }) => <FeedCard rating={item} />}
        ItemSeparatorComponent={() => <View style={{ height: 1, marginHorizontal: PAD, backgroundColor: color.lineStrong }} />}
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

            {/* Friends' tables: a story-style row. A ring means they posted this week. */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.xs, marginBottom: space.sm }} contentContainerStyle={{ paddingHorizontal: PAD - 4, gap: 10 }}>
              {[me.id, ...friendsOf(me.id)].map((id) => {
                const u = user(id);
                const mine = id === me.id;
                const latest = ratings.filter((r) => r.userId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
                const fresh = !!latest && Date.now() - new Date(latest.createdAt).getTime() < 7 * 864e5;
                const go = () => (mine ? router.push('/rate') : fresh ? router.push(`/post/${latest.id}`) : router.push(`/user/${id}`));
                return (
                  <Tap key={id} onPress={go} accessibilityLabel={mine ? 'Your table. Rate a spot' : `${u.name}${fresh ? ', new post' : ''}`} style={{ width: 76, alignItems: 'center' }}>
                    <View style={{ width: 72, height: 72, borderRadius: 36, borderWidth: 2.5, borderColor: fresh ? color.maroon : mine ? 'transparent' : color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
                      <Avatar user={u} size={62} />
                      {mine && (
                        <View style={{ position: 'absolute', right: 0, bottom: 0, width: 24, height: 24, borderRadius: 12, backgroundColor: color.maroon, borderWidth: 2, borderColor: color.paper, alignItems: 'center', justifyContent: 'center' }}>
                          <Icon name="plus" size={13} color={color.white} strokeWidth={2.6} />
                        </View>
                      )}
                    </View>
                    <T numberOfLines={1} style={{ fontSize: 13, marginTop: 5, color: fresh || mine ? color.ink : color.inkSoft }}>{mine ? 'Your table' : u.name.split(' ')[0]}</T>
                  </Tap>
                );
              })}
            </ScrollView>

            {/* 2. Search */}
            <Tap
              onPress={() => router.push('/search')}
              accessibilityLabel="Search a spot, dish or friend"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: PAD, marginTop: space.xs, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.sunken }}
            >
              <Icon name="search" size={19} color={color.ink} strokeWidth={1.7} />
              <T style={{ fontSize: 16, color: color.inkSoft }}>Search a spot, dish or friend</T>
            </Tap>

            {/* 3. Discovery */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
              {QUICK.map((q) => (
                <Tap
                  key={q.label}
                  haptic
                  onPress={q.go}
                  accessibilityLabel={q.label}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: q.lead ? color.mustard : color.lineStrong, backgroundColor: q.lead ? color.mustard : color.paper }}
                >
                  <Icon name={q.icon} size={14} color={color.ink} strokeWidth={1.8} />
                  <T style={{ fontFamily: font.medium, fontSize: 15, color: color.ink }}>{q.label}</T>
                </Tap>
              ))}
            </ScrollView>

            {/* 4. Monthly recap */}
            <PendingReviews style={{ marginHorizontal: PAD, marginTop: space.lg }} />
            {recap && <RecapEntry style={{ marginHorizontal: PAD, marginTop: space.lg }} />}

            {/* 5. Better with friends */}
            {friendCount < 3 && (
              <View style={{ marginHorizontal: PAD, marginTop: space.lg, padding: 18, borderRadius: 12, borderWidth: 1, borderColor: color.lineStrong }}>
                <T style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 25, color: color.maroon }}>Sufra is better with friends</T>
                <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 4 }}>Only friends see your ratings. Add a few to fill your feed{friendCount ? ` (${friendCount} so far)` : ''}.</T>
                <Tap onPress={() => router.push('/search?tab=people')} accessibilityLabel="Find friends" style={{ height: 48, marginTop: space.md, borderRadius: 10, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
                  <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.white }}>Find friends</T>
                </Tap>
              </View>
            )}

            {/* 6. Halal guides, built from real places near you */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.xl }}>
              <T style={{ flex: 1, ...sectionTitle }}>Halal guides</T>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.sm }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 12 }}>
              {guides.map((g) => (
                <Tap key={g.key} onPress={() => router.push({ pathname: '/guide/[key]', params: { key: g.key } })} accessibilityLabel={`${g.title}. You've been to ${g.been} of ${g.places.length}`} style={{ width: 210, borderRadius: 12, overflow: 'hidden', backgroundColor: color.maroon }}>
                  <Mosaic placeIds={g.places.slice(0, 4).map((p) => p.id)} size={210} />
                  <View style={{ padding: 12 }}>
                    <T numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 17, lineHeight: 22, color: color.white }}>{g.title}</T>
                    <T style={{ fontSize: 14, lineHeight: 19, color: color.mustard, marginTop: 4 }}>You’ve been to {g.been} of {g.places.length}</T>
                  </View>
                </Tap>
              ))}
            </ScrollView>

            {/* 7. What did you eat? */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, marginTop: space.xl }}>
              <Avatar user={me} size={44} />
              <Tap onPress={() => router.push('/rate')} accessibilityLabel="What did you eat today? Rate a spot" style={{ flex: 1, height: 46, borderRadius: 23, paddingHorizontal: 18, justifyContent: 'center', backgroundColor: color.sunken }}>
                <T style={{ fontSize: 16, color: color.inkSoft }}>What did you eat today?</T>
              </Tap>
            </View>

            {/* 6. At the table */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.xl }}>
              <T style={{ flex: 1, ...sectionTitle }}>Your feed</T>
              <Tap onPress={() => toggle('filter')} accessibilityLabel={`Sort posts: ${sort === 'top' ? 'top rated' : 'newest'}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong }}>
                <Icon name="sliders" size={18} color={color.ink} strokeWidth={1.7} />
              </Tap>
            </View>
            {panel === 'filter' && (
              <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginTop: space.sm }}>
                {([['newest', 'Newest'], ['top', 'Top rated']] as const).map(([k, label]) => (
                  <Tap key={k} onPress={() => { setSort(k); setPanel(null); }} accessibilityLabel={`Sort by ${label}`} style={{ height: 38, paddingHorizontal: 16, justifyContent: 'center', borderRadius: 19, borderWidth: 1, borderColor: sort === k ? color.mustard : color.lineStrong, backgroundColor: sort === k ? color.mustard : color.paper }}>
                    <T style={{ fontFamily: font.medium, fontSize: 15, color: color.ink }}>{label}</T>
                  </Tap>
                ))}
              </View>
            )}
            <View style={{ height: 1, marginHorizontal: PAD, marginTop: space.md, backgroundColor: color.lineStrong }} />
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
