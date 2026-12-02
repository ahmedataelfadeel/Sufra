import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon, type IconName } from '../../components/Icon';
import { DishArt } from '../../components/DishArt';
import { Photo, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { useMyRecap } from '../../data/useRecap';
import { dishFor, type DishKind } from '../../data/dishes';
import { color, font, PAD, radius, space } from '../../theme';

type Sort = 'newest' | 'top';

// Discovery chips. Each opens the place it names; Nearby is the default way in, so it's marked.
const QUICK: { label: string; icon: IconName; lead?: boolean; go: () => void }[] = [
  { label: 'Nearby', icon: 'pin', lead: true, go: () => router.push({ pathname: '/explore', params: { view: 'list' } }) },
  { label: 'Trending', icon: 'trend', go: () => router.push({ pathname: '/friends', params: { scope: 'all' } }) },
  { label: 'Saved', icon: 'bookmark', go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
  { label: 'Open now', icon: 'clock', go: () => router.push({ pathname: '/explore', params: { view: 'list', open: '1' } }) },
];

export default function Feed() {
  const insets = useSafeAreaInsets();
  const { ratings, isFriend, me, wantToTry, user, restaurant, requests, acceptRequest, declineRequest } = useStore();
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

  const want = wantToTry[me.id] ?? [];
  const photoOf = (ids: string[]) => ratings.find((r) => ids.includes(r.restaurantId) && r.photoUri);
  const wantPhoto = photoOf(want);
  const boardPhoto = [...ratings].filter((r) => r.photoUri && (isFriend(r.userId) || r.userId === me.id)).sort((a, b) => b.score - a.score)[0];
  const thumbOf = (r: (typeof ratings)[number] | undefined, fallback: string) =>
    r ? { uri: r.photoUri, kind: dishFor(r.dish, restaurant(r.restaurantId).motif), seed: r.id } : { kind: dishFor(fallback), seed: fallback };
  const lists = [
    { key: 'want', title: 'Want to try', sub: `${want.length} saved`, icon: 'bookmark' as const, thumb: thumbOf(wantPhoto, 'biryani'), go: () => router.push({ pathname: '/lists', params: { tab: 'want' } }) },
    { key: 'board', title: 'Leaderboard', sub: 'You + friends', icon: 'trophy' as const, thumb: thumbOf(boardPhoto, 'kebab'), go: () => router.push({ pathname: '/lists', params: { tab: 'board' } }) },
  ];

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
            <Link label="Find friends" onPress={() => router.push('/people')} />
          </View>
        }
        ListHeaderComponent={
          <View style={{ paddingTop: insets.top + space.sm }}>
            {/* 1. Header */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52 }}>
              <Wordmark />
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
              onPress={() => router.push({ pathname: '/explore', params: { view: 'list', focus: String(Date.now()) } })}
              accessibilityLabel="Search spots, dishes, friends"
              style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: PAD, marginTop: space.xs, paddingHorizontal: 14, borderRadius: 12, backgroundColor: color.sunken }}
            >
              <Icon name="search" size={19} color={color.ink} strokeWidth={1.7} />
              <T style={{ fontSize: 16, color: color.inkSoft }}>Spots, dishes, friends</T>
            </Tap>

            {/* 3. Discovery */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
              {QUICK.map((q) => (
                <Tap
                  key={q.label}
                  haptic
                  onPress={q.go}
                  accessibilityLabel={q.label}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 36, paddingHorizontal: 13, borderRadius: 18, borderWidth: 1, borderColor: q.lead ? color.mustardTint : color.lineStrong, backgroundColor: q.lead ? color.mustardTint : color.paper }}
                >
                  <Icon name={q.icon} size={14} color={color.ink} strokeWidth={1.8} />
                  <T style={{ fontFamily: font.medium, fontSize: 14, color: color.ink }}>{q.label}</T>
                </Tap>
              ))}
            </ScrollView>

            {/* 4. Monthly recap */}
            {recap && <RecapEntry />}

            {/* 5. Your lists */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.lg }}>
              <T style={{ flex: 1, fontFamily: font.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 }}>Your lists</T>
              <Link label="See all" onPress={() => router.push('/lists')} />
            </View>
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: PAD, marginTop: 2 }}>
              {lists.map((l) => (
                <Tap key={l.key} onPress={l.go} accessibilityLabel={`${l.title}, ${l.sub}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10, padding: 8, borderRadius: 12, backgroundColor: color.sunken }}>
                  <Thumb {...l.thumb} alt={l.title} />
                  <View style={{ flex: 1 }}>
                    <Icon name={l.icon} size={16} color={color.ink} strokeWidth={1.7} />
                    <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 15, lineHeight: 20, marginTop: 3, letterSpacing: -0.2 }}>{l.title}</T>
                    <T numberOfLines={1} style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>{l.sub}</T>
                  </View>
                </Tap>
              ))}
            </View>

            {/* 6. At the table */}
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.xl }}>
              <T style={{ flex: 1, fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 }}>At the table</T>
              <Tap onPress={() => toggle('filter')} accessibilityLabel={`Sort posts: ${sort === 'top' ? 'top rated' : 'newest'}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong }}>
                <Icon name="sliders" size={18} color={color.ink} strokeWidth={1.7} />
              </Tap>
            </View>
            {panel === 'filter' && (
              <View style={{ flexDirection: 'row', gap: space.sm, paddingHorizontal: PAD, marginTop: space.sm }}>
                {([['newest', 'Newest'], ['top', 'Top rated']] as const).map(([k, label]) => (
                  <Tap key={k} onPress={() => { setSort(k); setPanel(null); }} accessibilityLabel={`Sort by ${label}`} style={{ height: 36, paddingHorizontal: 13, justifyContent: 'center', borderRadius: 18, borderWidth: 1, borderColor: sort === k ? color.maroon : color.lineStrong, backgroundColor: sort === k ? color.maroon : color.paper }}>
                    <T style={{ fontFamily: font.medium, fontSize: 14, color: sort === k ? color.white : color.ink }}>{label}</T>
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

/** Small square thumbnail: the photo if there is one, otherwise a drawn plate (never passed off as a photo). */
function Thumb({ uri, kind, seed, alt }: { uri?: string; kind?: DishKind; seed: string; alt: string }) {
  if (uri) return <Photo uri={uri} width={56} height={56} alt={alt} rounded={10} />;
  return (
    <View style={{ width: 56, height: 56, borderRadius: 10, overflow: 'hidden', backgroundColor: color.photo, alignItems: 'center', justifyContent: 'center' }}>
      {kind ? <DishArt kind={kind} seed={seed} size={74} /> : <Icon name="bookmark" size={18} color={color.faint} />}
    </View>
  );
}

/** Shallow rust banner that opens the monthly recap, with this month's top dish cropped on the right. */
function RecapEntry() {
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
      style={{ marginHorizontal: PAD, marginTop: space.lg, height: 88, borderRadius: 12, overflow: 'hidden', backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center' }}
    >
      <View style={{ flex: 1, paddingLeft: 18, paddingRight: 4 }}>
        <T numberOfLines={1} style={{ fontFamily: font.archivo, fontSize: 24, lineHeight: 28, color: color.mustard }}>{`YOUR ${recap.monthName.toUpperCase()} TABLE`}</T>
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
