import { router } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { OPEN_PREFS, useStore } from '../data/store';
import { color, font, radius, space } from '../theme';
import { FeedCard } from './FeedCard';
import { Icon } from './Icon';
import { PlaceRow } from './PlaceRow';
import { RecapBanner } from './RecapBanner';
import { Avatar, Button, Divider, T, Tap } from './ui';

export function Profile({ userId, back }: { userId: string; back?: boolean }) {
  const insets = useSafeAreaInsets();
  const { user, ratings, me, restaurant, reset, friendsOf, relation, requestFriend, cancelRequest, acceptRequest, declineRequest, removeFriend } = useStore();
  const u = user(userId);
  const isMe = userId === me.id;
  const rel = relation(userId);
  // Ratings and posts are for friends only.
  const canSee = rel === 'me' || rel === 'friend';

  const theirs = useMemo(() => (canSee ? ratings.filter((r) => r.userId === userId) : []), [ratings, userId, canSee]);
  const ranked = [...theirs].sort((a, b) => b.score - a.score);
  const recent = [...theirs].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
  const friendCount = friendsOf(userId).length;

  // Top cuisine, for a one-line "taste" summary.
  const topCuisine = useMemo(() => {
    const c = new Map<string, number>();
    theirs.forEach((r) => {
      const k = restaurant(r.restaurantId).cuisine;
      c.set(k, (c.get(k) ?? 0) + 1);
    });
    return [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  }, [theirs, restaurant]);

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingTop: insets.top + space.sm, paddingBottom: space.xxxl }}>
      {back && (
        <Tap onPress={() => router.back()} style={{ paddingHorizontal: space.md, paddingVertical: space.sm, alignSelf: 'flex-start' }} accessibilityLabel="Back">
          <Icon name="chevronLeft" size={26} />
        </Tap>
      )}

      <View style={{ paddingHorizontal: space.lg, paddingTop: back ? 0 : space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Avatar user={u} size={72} />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.extrabold, fontSize: 22, lineHeight: 26, letterSpacing: -0.3 }}>{u.name}</T>
            <T v="small">
              @{u.handle} · {u.school} {u.year ?? ''}
            </T>
          </View>
        </View>
        {u.bio ? (
          <T v="body" style={{ marginTop: space.md }}>
            {u.bio}
          </T>
        ) : null}

        <View style={{ flexDirection: 'row', marginTop: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.card }}>
          {[
            ...(canSee ? [{ n: new Set(theirs.map((r) => r.restaurantId)).size, l: 'Been' }] : []),
            { n: friendCount, l: friendCount === 1 ? 'Friend' : 'Friends' },
          ].map((s, i) => (
            <View key={s.l} style={{ flex: 1, alignItems: 'center', paddingVertical: space.md, borderLeftWidth: i ? 1 : 0, borderLeftColor: color.line }}>
              <T style={{ fontFamily: font.displayBold, fontSize: 24, color: color.ink }}>{s.n}</T>
              <T v="caption">{s.l}</T>
            </View>
          ))}
        </View>

        {topCuisine ? (
          <T v="small" style={{ marginTop: space.md }}>
            Eats the most <T v="smallStrong">{topCuisine}</T>
          </T>
        ) : null}

        {isMe && <StandardCard />}
        {isMe && <RecapBanner style={{ marginTop: space.lg }} />}

        {isMe && <Button label="Find friends" kind="secondary" onPress={() => router.push('/people')} style={{ marginTop: space.lg }} />}

        {rel === 'none' && <Button label="Add friend" onPress={() => requestFriend(userId)} style={{ marginTop: space.lg }} />}
        {rel === 'outgoing' && <Button label="Requested · Cancel" kind="secondary" onPress={() => cancelRequest(userId)} style={{ marginTop: space.lg }} />}
        {rel === 'incoming' && (
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.lg }}>
            <Button label="Accept friend request" onPress={() => acceptRequest(userId)} style={{ flex: 1 }} />
            <Button label="Decline" kind="secondary" onPress={() => declineRequest(userId)} />
          </View>
        )}
        {rel === 'friend' && <Button label="Friends · Remove" kind="secondary" onPress={() => removeFriend(userId)} style={{ marginTop: space.lg }} />}
        {!canSee && (
          <T v="small" style={{ marginTop: space.lg, textAlign: 'center' }}>
            {rel === 'outgoing'
              ? `Once ${u.name.split(' ')[0]} accepts, you’ll see their ratings and posts.`
              : `Ratings and posts are only shared between friends. Add ${u.name.split(' ')[0]} to see theirs.`}
          </T>
        )}
      </View>

      {ranked.length > 0 && (
        <View style={{ marginTop: space.xl }}>
          <T v="eyebrow" style={{ paddingHorizontal: space.lg, marginBottom: space.xs }}>
            {isMe ? 'Your top spots' : `${u.name.split(' ')[0]}’s top spots`}
          </T>
          {ranked.slice(0, 5).map((r, i) => (
            <View key={r.id}>
              {i > 0 && <Divider inset={space.lg + 22 + space.md} />}
              <PlaceRow place={restaurant(r.restaurantId)} rank={i + 1} score={r.score} showFriends={false} />
            </View>
          ))}
        </View>
      )}

      {recent.length > 0 && (
        <View style={{ marginTop: space.xl }}>
          <T v="eyebrow" style={{ paddingHorizontal: space.lg }}>
            Recent
          </T>
          {recent.map((r, i) => (
            <View key={r.id}>
              {i > 0 && <Divider inset={space.lg + 36 + space.md} />}
              <FeedCard rating={r} />
            </View>
          ))}
        </View>
      )}

      {isMe && (
        <View style={{ paddingHorizontal: space.lg, marginTop: space.xxl, gap: space.sm }}>
          <Divider />
          <T v="caption" style={{ marginTop: space.md }}>
            Restaurants are real LA spots with sourced halal info. People, ratings and reviews are demo content for the MTC demo.
          </T>
          <T v="caption" style={{ color: color.maroon, fontFamily: font.semibold }} onPress={reset}>
            Reset demo data
          </T>
        </View>
      )}
    </ScrollView>
  );
}

const TOGGLES: { key: 'zabihaOnly' | 'handSlaughterOnly' | 'noPork' | 'noAlcohol' | 'noCrossContamination' | 'strict'; label: string }[] = [
  { key: 'zabihaOnly', label: 'Zabiha only' },
  { key: 'handSlaughterOnly', label: 'Hand-slaughtered only' },
  { key: 'noPork', label: 'Skip places that serve pork' },
  { key: 'noAlcohol', label: 'Skip places that serve alcohol' },
  { key: 'noCrossContamination', label: 'No cross-contamination' },
  { key: 'strict', label: 'Hide places with unconfirmed details' },
];

function StandardCard() {
  const { prefs, setPrefs } = useStore();
  const p = prefs ?? OPEN_PREFS;
  return (
    <View style={{ marginTop: space.lg, padding: space.lg, borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.card }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Icon name="shield" size={18} color={color.maroon} />
        <T v="bodyStrong" style={{ flex: 1 }}>
          Your halal standard
        </T>
        <Tap onPress={() => router.push({ pathname: '/welcome', params: { edit: '1' } })} style={{ paddingHorizontal: space.sm, paddingVertical: 4 }}>
          <T v="smallStrong" style={{ color: color.maroon }}>
            Trusted sources
          </T>
        </Tap>
      </View>
      {TOGGLES.map((t) => (
        <View key={t.key} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, marginTop: space.xs }}>
          <T v="body" style={{ flex: 1 }}>
            {t.label}
          </T>
          <Switch
            value={p[t.key]}
            onValueChange={(v) => setPrefs({ ...p, [t.key]: v })}
            accessibilityLabel={t.label}
            trackColor={{ true: color.maroon, false: color.line }}
            thumbColor={color.white}
            {...({ activeThumbColor: color.white } as object)}
          />
        </View>
      ))}
    </View>
  );
}
