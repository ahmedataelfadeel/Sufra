import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Linking, Platform, ScrollView, Share, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import Svg, { ClipPath, Defs, LinearGradient, Path, Rect, Stop } from 'react-native-svg';

import { HalalPanel, HalalTags, StandardBanner } from '../../components/Halal';
import { Icon, type IconName } from '../../components/Icon';
import { PlacesMap } from '../../components/PlacesMap';
import { SectionHead } from '../../components/SectionHead';
import { Avatar, Photo, Reveal, Score, T, Tag, Tap } from '../../components/ui';
import { useGalleryPhotos } from '../../data/photos';
import { fmtMiles, milesFrom, rankOf, tasteMatch, timeAgo, useStore } from '../../data/store';
import type { Rating } from '../../data/types';
import { usePrefs } from '../../data/usePrefs';
import { useAppWidth } from '../../layout';
import { color, font, PAD, radius, space } from '../../theme';

const HERO_H = 330;
/** Side padding for the header block, a little wider than the rest, like the reference. */
const SIDE = 20;

type TabKey = 'overview' | 'reviews' | 'halal';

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
  const [tab, setTab] = useState<TabKey>('overview');

  const { mine, friends } = useMemo(() => {
    const all = ratings.filter((r) => r.restaurantId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      mine: all.find((r) => r.userId === me.id),
      friends: all.filter((r) => isFriend(r.userId)),
    };
  }, [ratings, id, isFriend, me.id]);

  const gallery = useGalleryPhotos(place, friends, (uid) => user(uid).name.split(' ')[0]);
  const myRank = rankOf(ratings, me.id, id);
  // Taste match with the friends who rated this place, averaged.
  const matches = [...new Set(friends.map((r) => r.userId))].map((f) => tasteMatch(ratings, me.id, f)).filter((m): m is number => m != null);
  const match = matches.length ? Math.round(matches.reduce((a, b) => a + b, 0) / matches.length) : undefined;

  const heroH = HERO_H + insets.top;
  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  const share = () => Share.share({ message: `${place.name}, ${place.address} (on Sufra)` }).catch(() => {});
  const directions = () => {
    const q = encodeURIComponent(`${place.name}, ${place.address}`);
    Linking.openURL(Platform.OS === 'ios' ? `http://maps.apple.com/?daddr=${q}` : `https://www.google.com/maps/dir/?api=1&destination=${q}`);
  };
  const shown = Math.min(index, Math.max(0, gallery.photos.length - 1));

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + space.xxxl }}>
        {/* Where it is: a map with the place pinned, and the name over it. */}
        <View style={{ height: heroH, backgroundColor: color.sunken }}>
          <PlacesMap places={[place]} center={place} selectedId={place.id} onSelect={() => {}} onSearchArea={() => {}} bottomInset={120} />
          <Svg pointerEvents="none" width={width} height={170} style={{ position: 'absolute', bottom: 0, left: 0 }}>
            <Defs>
              <LinearGradient id="mapFade" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color.paper} stopOpacity={0} />
                <Stop offset="0.55" stopColor={color.paper} stopOpacity={0.85} />
                <Stop offset="1" stopColor={color.paper} stopOpacity={1} />
              </LinearGradient>
            </Defs>
            <Rect x={0} y={0} width={width} height={170} fill="url(#mapFade)" />
          </Svg>
          <View style={{ position: 'absolute', top: insets.top + space.sm, left: PAD - 6, right: PAD - 6, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <RoundBtn icon="chevronLeft" label="Back" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} />
            <View style={{ flex: 1 }} />
            <RoundBtn icon={saved ? 'bookmarkFill' : 'bookmark'} label={saved ? 'Saved to want to try' : 'Save to want to try'} onPress={() => toggleWant(id)} />
            <RoundBtn icon="share" label="Share" onPress={share} />
          </View>
          <View pointerEvents="box-none" style={{ position: 'absolute', left: SIDE, right: SIDE, bottom: space.md, flexDirection: 'row', alignItems: 'flex-end', gap: 12 }}>
            <T style={{ flex: 1, fontFamily: font.extrabold, fontSize: 34, lineHeight: 38, letterSpacing: -0.8 }}>{place.name}</T>
            <Tap onPress={() => router.push({ pathname: '/rate', params: { id } })} accessibilityLabel={mine ? 'Rate again' : 'Rate it'} style={{ height: 42, paddingHorizontal: 18, borderRadius: 21, backgroundColor: mine ? color.sunken : color.maroon, borderWidth: mine ? 1 : 0, borderColor: color.lineStrong, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              {mine && <Icon name="check" size={16} color={color.maroon} strokeWidth={2.4} />}
              <T style={{ fontFamily: font.semibold, fontSize: 16, color: mine ? color.ink : color.white }}>{mine ? 'Rate again' : 'Rate it'}</T>
            </Tap>
          </View>
        </View>

        <View style={{ paddingHorizontal: SIDE, paddingTop: space.xs }}>
          <T style={{ fontSize: 15, color: color.inkSoft }}>{place.address}</T>

          {/* Stars and review count, from real ratings only. */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm }}>
            {st.count > 0 && <Stars value={st.avg} />}
            <Icon name="comment" size={17} color={color.ink} strokeWidth={1.6} />
            <T style={{ marginLeft: 6, fontSize: 16, color: color.ink }}>{st.count ? `${st.count} ${st.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}</T>
          </View>

          {/* Where, how much, how far. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: space.xl, rowGap: space.sm, marginTop: space.md }}>
            <Fact icon="pin" text={place.neighborhood} />
            {place.price ? <Fact icon="cash" text={'$'.repeat(place.price)} /> : null}
            <Fact icon="navigate" text={`${fmtMiles(milesFrom(place))} away`} />
          </View>

          {/* Tags: the cuisine and every halal fact, including how the meat is slaughtered. */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: space.lg }}>
            <Tag>{place.cuisine}</Tag>
            <HalalTags halal={place.halal} max={10} bare />
            {place.halal.slaughter == null && <Tag>Slaughter method not confirmed</Tag>}
          </View>
        </View>

        {/* Photos: real ones only (the place's own, or friends' from their reviews). */}
        {gallery.photos.length > 0 && (
          <>
            <T style={{ paddingHorizontal: SIDE, marginTop: space.xl, fontFamily: font.bold, fontSize: 22 }}>Photos</T>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.sm }} contentContainerStyle={{ paddingHorizontal: SIDE, gap: 10 }}>
              {gallery.photos.map((p, i) => (
                <View key={p.uri + i}>
                  <Photo uri={p.uri} width={230} height={230} alt={`Photo ${i + 1} of ${place.name}`} rounded={12} />
                  <T numberOfLines={1} style={{ width: 230, fontSize: 12, color: color.inkSoft, marginTop: 4 }}>{p.credit}</T>
                </View>
              ))}
            </ScrollView>
          </>
        )}

        {/* Tabs, underlined in rust. */}
        <View style={{ flexDirection: 'row', gap: space.xxl, paddingHorizontal: SIDE, marginTop: space.xl, borderBottomWidth: 1, borderBottomColor: color.line }}>
          {TABS.map((t) => {
            const on = t.key === tab;
            return (
              <Tap key={t.key} haptic onPress={() => setTab(t.key)} accessibilityLabel={t.label}>
                <View style={{ height: 44, justifyContent: 'center', marginBottom: -1, borderBottomWidth: 2, borderBottomColor: on ? color.maroon : 'transparent' }}>
                  <T style={{ fontFamily: on ? font.semibold : font.medium, fontSize: 16, color: on ? color.maroon : color.inkSoft }}>{t.label}</T>
                </View>
              </Tap>
            );
          })}
        </View>

        {/* Quick actions, as rounded pills in a row. */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: space.sm, paddingHorizontal: SIDE, paddingTop: space.lg }}>
          <Pill label={mine ? 'Rank it again' : 'Rank it'} onPress={() => router.push({ pathname: '/rate', params: { id } })} />
          <Pill label={saved ? 'Saved' : 'Want to try'} onPress={() => toggleWant(id)} />
          <Pill label="Directions" onPress={directions} />
          <Pill label="Order" onPress={() => router.push({ pathname: '/order', params: { id } })} />
        </ScrollView>

        {tab === 'overview' && (
          <>
            <View style={{ paddingHorizontal: SIDE }}>
              <View style={{ flexDirection: 'row', marginTop: space.xl, borderWidth: 1, borderColor: color.line, borderRadius: radius.md }}>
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
              {answered && (
                <View style={{ marginTop: space.md }}>
                  <StandardBanner check={check(place)} />
                </View>
              )}
              {place.dishes.length > 0 && (
                <T v="small" style={{ marginTop: space.md }}>
                  Known for <T v="smallStrong">{place.dishes.slice(0, 4).join(', ')}</T>
                </T>
              )}
            </View>
            <SectionHead
              title="What friends are saying"
              right={
                friends.length > 3 ? (
                  <Tap onPress={() => setTab('reviews')} style={{ height: 44, paddingHorizontal: 8, marginRight: -8, justifyContent: 'center' }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.maroon }}>{`See all ${friends.length}`}</T>
                  </Tap>
                ) : undefined
              }
            />
            {friends.length === 0 ? (
              <T v="small" style={{ paddingHorizontal: PAD }}>None of your friends have ranked this yet. Be the first.</T>
            ) : (
              friends.slice(0, 3).map((r, i) => <Review key={r.id} rating={r} first={i === 0} />)
            )}
          </>
        )}

        {tab === 'reviews' && (
          <>
            <SectionHead title="Friends" />
            {friends.length === 0 ? (
              <T v="small" style={{ paddingHorizontal: PAD }}>None of your friends have ranked this yet. Be the first.</T>
            ) : (
              friends.map((r, i) => <Review key={r.id} rating={r} first={i === 0} />)
            )}
            <T v="caption" style={{ paddingHorizontal: PAD, marginTop: space.xl }}>
              Ratings and reviews in this build are demo content, not real customer reviews.
            </T>
          </>
        )}

        {tab === 'halal' && (
          <View style={{ paddingHorizontal: SIDE, paddingTop: space.xl, gap: space.md }}>
            {answered && <StandardBanner check={check(place)} />}
            <HalalPanel halal={place.halal} />
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const TABS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'reviews', label: 'Reviews' },
  { key: 'halal', label: 'Halal' },
];

/** Five stars in rust, filled to the nearest half. */
function Stars({ value }: { value: number }) {
  const v = Math.round(value * 2) / 2;
  const d = 'M12 2.8l2.75 5.7 6.25.8-4.6 4.3 1.2 6.2L12 16.8l-5.6 3 1.2-6.2-4.6-4.3 6.25-.8z';
  return (
    <View style={{ flexDirection: 'row', gap: 3, marginRight: space.md }} accessibilityLabel={`${v} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((n) => {
        const fill = v >= n ? 1 : v >= n - 0.5 ? 0.5 : 0;
        return (
          <Svg key={n} width={19} height={19} viewBox="0 0 24 24">
            <Defs>
              <ClipPath id={`half${n}`}>
                <Rect x={0} y={0} width={12} height={24} />
              </ClipPath>
            </Defs>
            <Path d={d} fill="none" stroke={color.maroon} strokeWidth={1.6} strokeLinejoin="round" />
            {fill === 1 && <Path d={d} fill={color.maroon} stroke={color.maroon} strokeWidth={1.6} strokeLinejoin="round" />}
            {fill === 0.5 && <Path d={d} fill={color.maroon} clipPath={`url(#half${n})`} />}
          </Svg>
        );
      })}
    </View>
  );
}

function Fact({ icon, text }: { icon: IconName; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Icon name={icon} size={19} color={color.ink} strokeWidth={1.7} />
      <T style={{ fontSize: 16, color: color.ink }}>{text}</T>
    </View>
  );
}

function Pill({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Tap haptic onPress={onPress} accessibilityLabel={label} style={{ height: 44, paddingHorizontal: 20, borderRadius: 22, backgroundColor: color.sunken, alignItems: 'center', justifyContent: 'center' }}>
      <T style={{ fontFamily: font.medium, fontSize: 15, color: color.ink }}>{label}</T>
    </Tap>
  );
}

function RoundBtn({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 42, height: 42, borderRadius: 21, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.15)' } as object}>
      <Icon name={icon} size={21} color={color.ink} strokeWidth={1.8} />
    </Tap>
  );
}

function HeaderIcon({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Icon name={icon} size={24} color={color.white} strokeWidth={1.8} />
    </Tap>
  );
}

function PhotoFill({ uri, width, height, alt }: { uri: string; width: number; height: number; alt: string }) {
  return (
    <View style={{ width, height }}>
      <Photo uri={uri} width={width} height={height} alt={alt} />
    </View>
  );
}




function Stat({ children, first }: { children: React.ReactNode; first?: boolean }) {
  return <View style={{ flex: 1, alignItems: 'center', gap: 4, paddingVertical: space.md, borderLeftWidth: first ? 0 : 1, borderLeftColor: color.line }}>{children}</View>;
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
