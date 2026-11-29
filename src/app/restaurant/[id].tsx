import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, ScrollView, Share, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HalalPanel, StandardBanner } from '../../components/Halal';
import { Icon, type IconName } from '../../components/Icon';
import { SectionHead } from '../../components/SectionHead';
import { Avatar, Photo, Reveal, Score, T, Tap } from '../../components/ui';
import { useGalleryPhotos } from '../../data/photos';
import { fmtMiles, milesFrom, rankOf, tasteMatch, timeAgo, useStore } from '../../data/store';
import type { Rating } from '../../data/types';
import { usePrefs } from '../../data/usePrefs';
import { useAppWidth } from '../../layout';
import { color, font, PAD, radius, space } from '../../theme';

const GALLERY_H = 300;

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const width = useAppWidth();
  const { restaurant, stats, ratings, isFriend, me, user, wantToTry, toggleWant } = useStore();
  const place = restaurant(id);
  const st = stats(id);
  const saved = (wantToTry[me.id] ?? []).includes(id);
  const { answered, check } = usePrefs();
  const [index, setIndex] = useState(0);
  const [allFriends, setAllFriends] = useState(false);

  const { mine, friends, community } = useMemo(() => {
    const all = ratings.filter((r) => r.restaurantId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      mine: all.find((r) => r.userId === me.id),
      friends: all.filter((r) => isFriend(r.userId)),
      community: all.filter((r) => r.userId !== me.id && !isFriend(r.userId)),
    };
  }, [ratings, id, isFriend, me.id]);

  const gallery = useGalleryPhotos(place, friends, (uid) => user(uid).name.split(' ')[0]);
  const myRank = rankOf(ratings, me.id, id);
  // Taste match with the friends who rated this place, averaged.
  const matches = [...new Set(friends.map((r) => r.userId))].map((f) => tasteMatch(ratings, me.id, f)).filter((m): m is number => m != null);
  const match = matches.length ? Math.round(matches.reduce((a, b) => a + b, 0) / matches.length) : undefined;

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  const share = () => Share.share({ message: `${place.name}, ${place.address} (on Sufra)` }).catch(() => {});
  const directions = () => {
    const q = encodeURIComponent(`${place.name}, ${place.address}`);
    Linking.openURL(Platform.OS === 'ios' ? `http://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`);
  };
  const shownFriends = allFriends ? friends : friends.slice(0, 3);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.xxxl }}>
        {/* 1. Gallery of public photos */}
        <View style={{ height: GALLERY_H + insets.top, backgroundColor: color.photo }}>
          {gallery.photos.length > 0 ? (
            <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} onScroll={onScroll} scrollEventThrottle={32}>
              {gallery.photos.map((p, i) => (
                <View key={p.uri + i} style={{ width, height: GALLERY_H + insets.top }}>
                  <PhotoFill uri={p.uri} width={width} height={GALLERY_H + insets.top} alt={`Photo ${i + 1} of ${place.name}`} />
                </View>
              ))}
            </ScrollView>
          ) : (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="camera" size={24} color={color.faint} />
              {!gallery.loading && <T style={{ marginTop: 6, fontSize: 13, color: color.inkSoft }}>No photos yet</T>}
            </View>
          )}
          <View style={{ position: 'absolute', top: insets.top + space.sm, left: PAD, right: PAD, flexDirection: 'row' }}>
            <Circle icon="chevronLeft" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <View style={{ flex: 1 }} />
            <Circle icon="share" label="Share" onPress={share} />
            <View style={{ width: space.sm }} />
            <Circle icon={saved ? 'bookmarkFill' : 'bookmark'} label={saved ? 'Saved' : 'Save'} onPress={() => toggleWant(id)} />
          </View>
          {gallery.photos.length > 0 && (
            <>
              <Chip style={{ left: PAD }} text={gallery.photos[Math.min(index, gallery.photos.length - 1)].credit} />
              <Chip style={{ right: PAD }} text={`${Math.min(index, gallery.photos.length - 1) + 1} / ${gallery.photos.length}`} />
            </>
          )}
        </View>

        <View style={{ paddingHorizontal: PAD, paddingTop: PAD }}>
          {/* 2. Name and facts */}
          <T style={{ fontFamily: font.extrabold, fontSize: 26, lineHeight: 30, letterSpacing: -0.5 }}>{place.name}</T>
          <Line icon="pin" text={`${place.cuisine} · ${place.neighborhood} · ${fmtMiles(milesFrom(place))}`} />
          <Line icon="clock" text="Hours not confirmed yet" />

          {answered && (
            <View style={{ marginTop: space.md }}>
              <StandardBanner check={check(place)} />
            </View>
          )}

          {/* 3. Stats */}
          <View style={{ flexDirection: 'row', marginTop: space.lg, borderWidth: 1, borderColor: color.line, borderRadius: radius.md }}>
            <Stat first>
              {st.friendAvg != null ? (
                <Reveal trigger={st.friendAvg}>
                  <Score value={st.friendAvg} size="sm" />
                </Reveal>
              ) : (
                <T style={{ fontFamily: font.extrabold, fontSize: 20 }}>—</T>
              )}
              <T style={{ fontSize: 12, color: color.inkSoft, textAlign: 'center' }}>{st.friendCount ? `from ${st.friendCount} ${st.friendCount === 1 ? 'friend' : 'friends'}` : 'No friends yet'}</T>
            </Stat>
            <Stat>
              <T style={{ fontFamily: font.extrabold, fontSize: 20, lineHeight: 32 }}>{match != null ? `${match}%` : '—'}</T>
              <T style={{ fontSize: 12, color: color.inkSoft }}>taste match</T>
            </Stat>
            <Stat>
              <T style={{ fontFamily: font.extrabold, fontSize: 20, lineHeight: 32 }}>{myRank ? `#${myRank.rank}` : '—'}</T>
              <T style={{ fontSize: 12, color: color.inkSoft }}>{myRank ? `of your ${myRank.total}` : 'your rank'}</T>
            </Stat>
          </View>

          {/* 4. Actions */}
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md }}>
            <Btn label={mine ? 'Rank it again' : 'Rank it'} filled onPress={() => router.push({ pathname: '/rate', params: { id } })} />
            <Btn label={saved ? 'Saved' : 'Want to try'} icon={saved ? 'bookmarkFill' : 'bookmark'} onPress={() => toggleWant(id)} />
            <Tap onPress={directions} accessibilityLabel="Directions" style={{ width: 44, height: 44, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="navigate" size={18} color={color.ink} strokeWidth={1.7} />
            </Tap>
          </View>
          <Tap onPress={() => router.push({ pathname: '/order', params: { id } })} style={{ height: 44, marginTop: space.sm, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
            <T style={{ fontFamily: font.semibold, fontSize: 15 }}>Order from here</T>
          </Tap>
        </View>

        {/* 5. What friends are saying */}
        <SectionHead
          title="What friends are saying"
          right={
            friends.length > 3 ? (
              <Tap onPress={() => setAllFriends((v) => !v)} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}>
                <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.maroon }}>{allFriends ? 'Show less' : `See all ${friends.length}`}</T>
              </Tap>
            ) : undefined
          }
        />
        {friends.length === 0 ? (
          <T v="small" style={{ paddingHorizontal: PAD }}>None of your friends have ranked this yet. Be the first.</T>
        ) : (
          shownFriends.map((r, i) => <Review key={r.id} rating={r} first={i === 0} />)
        )}

        <SectionHead title="How it’s halal" />
        <View style={{ paddingHorizontal: PAD }}>
          <HalalPanel halal={place.halal} />
          {place.dishes.length > 0 && (
            <T v="small" style={{ marginTop: space.md }}>
              Known for <T v="smallStrong">{place.dishes.slice(0, 4).join(', ')}</T>
            </T>
          )}
        </View>

        <SectionHead title="From the community" />
        {community.length === 0 ? (
          <T v="small" style={{ paddingHorizontal: PAD }}>No community reviews yet.</T>
        ) : (
          community.map((r, i) => <Review key={r.id} rating={r} first={i === 0} />)
        )}
        <T v="caption" style={{ paddingHorizontal: PAD, marginTop: space.xl }}>
          Ratings and reviews in this build are demo content, not real customer reviews.
        </T>
      </ScrollView>
    </View>
  );
}

function PhotoFill({ uri, width, height, alt }: { uri: string; width: number; height: number; alt: string }) {
  return (
    <View style={{ width, height }}>
      <Photo uri={uri} width={width} height={height} alt={alt} />
    </View>
  );
}

function Circle({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.white, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={19} color={color.ink} strokeWidth={1.8} />
    </Tap>
  );
}

function Chip({ text, style }: { text: string; style: object }) {
  return (
    <View style={[{ position: 'absolute', bottom: space.md, maxWidth: '62%', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6, backgroundColor: 'rgba(25,25,25,0.6)' }, style]}>
      <T numberOfLines={1} style={{ fontFamily: font.medium, fontSize: 11, lineHeight: 14, color: color.white }}>
        {text}
      </T>
    </View>
  );
}

function Line({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
      <Icon name={icon} size={14} color={color.inkSoft} strokeWidth={1.7} />
      <T style={{ fontSize: 14, color: color.inkSoft }}>{text}</T>
    </View>
  );
}

function Stat({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return <View style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: space.md, borderLeftWidth: first ? 0 : 1, borderLeftColor: color.line }}>{children}</View>;
}

function Btn({ label, onPress, filled, icon }: { label: string; onPress: () => void; filled?: boolean; icon?: IconName }) {
  return (
    <Tap
      haptic
      onPress={onPress}
      style={{ flex: 1, height: 44, flexDirection: 'row', gap: 6, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', backgroundColor: filled ? color.maroon : color.white, borderWidth: filled ? 0 : 1, borderColor: color.lineStrong }}
    >
      {icon && <Icon name={icon} size={16} color={color.ink} />}
      <T style={{ fontFamily: font.bold, fontSize: 15, color: filled ? color.white : color.ink }}>{label}</T>
    </Tap>
  );
}

function Review({ rating, first }: { rating: Rating; first?: boolean }) {
  const { user } = useStore();
  const u = user(rating.userId);
  const ago = timeAgo(rating.createdAt);
  return (
    <View>
      {!first && <View style={{ height: 1, marginHorizontal: PAD, backgroundColor: color.line }} />}
      <Tap onPress={() => router.push(`/post/${rating.id}`)} style={{ paddingHorizontal: PAD, paddingVertical: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Avatar user={u} size={36} />
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.bold, fontSize: 15 }}>{u.name}</T>
            <T style={{ fontSize: 12, color: color.inkSoft }}>{/^\d/.test(ago) ? `${ago} ago` : ago}{rating.visits ? ` · ${rating.visits} ${rating.visits === 1 ? 'visit' : 'visits'}` : ''}</T>
          </View>
          <Score value={rating.score} size="sm" />
        </View>
        {rating.review || rating.dish ? (
          <T style={{ marginTop: space.sm, fontSize: 15, lineHeight: 21 }}>
            <T style={{ fontFamily: font.bold, fontSize: 15 }}>Notes: </T>
            {rating.review ?? ''}
            {rating.dish ? <T style={{ fontSize: 15, color: color.inkSoft }}>{rating.review ? ' · ' : ''}Ordered {rating.dish}</T> : null}
          </T>
        ) : null}
        {rating.photoUri ? (
          <View style={{ marginTop: space.sm }}>
            <Photo uri={rating.photoUri} width={96} height={96} alt={`${u.name}'s photo`} />
          </View>
        ) : null}
      </Tap>
    </View>
  );
}
