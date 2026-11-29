import { router, useLocalSearchParams } from 'expo-router';
import { useMemo } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { HalalPanel, StandardBanner } from '../../components/Halal';
import { Icon } from '../../components/Icon';
import { PlateArt } from '../../components/PlateArt';
import { Avatar, Button, Divider, Reveal, Score, T, Tap, dot, priceLabel } from '../../components/ui';
import { fmtMiles, milesFrom, timeAgo, useStore } from '../../data/store';
import type { Rating } from '../../data/types';
import { usePrefs } from '../../data/usePrefs';
import { useAppWidth } from '../../layout';
import { color, font, radius, space } from '../../theme';

export default function RestaurantScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const width = useAppWidth();
  const { restaurant, stats, ratings, isFriend, me, wantToTry, toggleWant } = useStore();
  const place = restaurant(id);
  const st = stats(id);
  const saved = (wantToTry[me.id] ?? []).includes(id);
  const { answered, check } = usePrefs();

  const { mine, friends, community } = useMemo(() => {
    const all = ratings.filter((r) => r.restaurantId === id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return {
      mine: all.find((r) => r.userId === me.id),
      friends: all.filter((r) => isFriend(r.userId)),
      community: all.filter((r) => r.userId !== me.id && !isFriend(r.userId)),
    };
  }, [ratings, id, isFriend, me.id]);

  const heroH = 230;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingBottom: 120 }}>
        <PlateArt place={place} width={width} height={heroH + insets.top} />

        <View style={{ paddingHorizontal: space.lg, paddingTop: space.xl }}>
          <T v="eyebrow">
            {dot(place.cuisine, priceLabel(place.price), place.neighborhood)}
          </T>
          <T v="display" style={{ marginTop: space.xs }}>
            {place.name}
          </T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: space.sm }}>
            <Icon name="pin" size={15} color={color.muted} />
            <T v="small">
              {place.address} · {fmtMiles(milesFrom(place))} from campus
            </T>
          </View>

          {answered && (
            <View style={{ marginTop: space.lg }}>
              <StandardBanner check={check(place)} />
            </View>
          )}

          {/* Scores: friends first, then everyone. */}
          <View style={{ flexDirection: 'row', marginTop: space.xl, gap: space.md }}>
            <ScoreBlock label="Friends" value={st.friendAvg} sub={st.friendCount ? `${st.friendCount} ${st.friendCount === 1 ? 'rating' : 'ratings'}` : 'None yet'} />
            <ScoreBlock label="Everyone" value={st.count ? st.avg : undefined} sub={`${st.count} ${st.count === 1 ? 'rating' : 'ratings'}`} />
            <ScoreBlock label="You" value={mine?.score} sub={mine ? (/^\d/.test(timeAgo(mine.createdAt)) ? `${timeAgo(mine.createdAt)} ago` : timeAgo(mine.createdAt)) : 'Not yet'} />
          </View>

          <T v="title" style={{ marginTop: space.xxl, marginBottom: space.md }}>
            How it’s halal
          </T>
          <HalalPanel halal={place.halal} />

          <T v="small" style={{ marginTop: space.md }}>
            Known for{' '}
            {place.dishes.slice(0, 4).map((d, i) => (
              <T key={d} v="smallStrong">
                {d}
                {i < Math.min(3, place.dishes.length - 1) ? ', ' : ''}
              </T>
            ))}
          </T>
        </View>

        <Section title="Friends who’ve been" ratings={friends} empty="None of your friends have rated this yet. Be the first." />
        <Section title="From the community" ratings={community} empty="No community reviews yet." />
        <T v="caption" style={{ paddingHorizontal: space.lg, marginTop: space.xl }}>
          Ratings and reviews in this build are demo content, not real customer reviews.
        </T>
      </ScrollView>

      {/* floating back button over the hero */}
      <Tap
        onPress={() => router.back()}
        accessibilityLabel="Back"
        style={{ position: 'absolute', top: insets.top + space.sm, left: space.md, width: 40, height: 40, borderRadius: 20, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' }}
      >
        <Icon name="chevronLeft" size={22} />
      </Tap>

      {/* sticky actions */}
      <View
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          bottom: 0,
          flexDirection: 'row',
          gap: space.md,
          paddingHorizontal: space.lg,
          paddingTop: space.md,
          paddingBottom: Math.max(insets.bottom, space.md),
          backgroundColor: color.paper,
          borderTopWidth: 1,
          borderTopColor: color.line,
        }}
      >
        <Tap
          haptic
          onPress={() => toggleWant(id)}
          accessibilityLabel="Want to try"
          style={{ width: 48, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center', backgroundColor: color.card }}
        >
          <Reveal trigger={saved} fromScale={0.85} fade={false} ms={160}>
            <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} color={saved ? color.maroon : color.ink} />
          </Reveal>
        </Tap>
        <Button kind="secondary" label={mine ? 'Rate again' : 'Rate'} onPress={() => router.push({ pathname: '/rate', params: { id } })} style={{ flex: 1 }} />
        <Button label="Order" onPress={() => router.push({ pathname: '/order', params: { id } })} style={{ flex: 1 }} />
      </View>
    </View>
  );
}

function ScoreBlock({ label, value, sub }: { label: string; value?: number; sub: string }) {
  return (
    <View style={{ flex: 1, alignItems: 'center', paddingVertical: space.md, borderRadius: radius.lg, backgroundColor: color.card, borderWidth: 1, borderColor: color.line }}>
      <Reveal trigger={value}>
        {value != null ? (
          <Score value={value} size="md" />
        ) : (
          <View style={{ width: 44, height: 44, borderRadius: 22, borderWidth: 1.25, borderStyle: 'dashed', borderColor: color.faint, alignItems: 'center', justifyContent: 'center' }}>
            <T v="caption">–</T>
          </View>
        )}
      </Reveal>
      <T v="smallStrong" style={{ marginTop: space.sm }}>
        {label}
      </T>
      <T v="caption">
        {sub}
      </T>
    </View>
  );
}

function Section({ title, ratings, empty }: { title: string; ratings: Rating[]; empty: string }) {
  const { user } = useStore();
  return (
    <View style={{ marginTop: space.xxl }}>
      <T v="title" style={{ paddingHorizontal: space.lg, marginBottom: space.sm }}>
        {title}
      </T>
      {ratings.length === 0 ? (
        <T v="small" style={{ paddingHorizontal: space.lg }}>
          {empty}
        </T>
      ) : (
        ratings.map((r, i) => {
          const u = user(r.userId);
          return (
            <View key={r.id}>
              {i > 0 && <Divider inset={space.lg + 32 + space.md} />}
              <Tap onPress={() => router.push(`/post/${r.id}`)}>
                <View style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingVertical: space.md }}>
                  <Avatar user={u} size={32} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <T v="bodyStrong" style={{ flex: 1 }}>
                        {u.name}
                      </T>
                      <T style={{ fontFamily: font.displayBold, fontSize: 16, color: color.maroon }}>{r.score.toFixed(1)}</T>
                    </View>
                    {r.review ? (
                      <T v="quote" style={{ marginTop: 4 }}>
                        “{r.review}”
                      </T>
                    ) : null}
                    <T v="caption" style={{ marginTop: 4 }}>
                      {r.dish ? `${r.dish} · ` : ''}
                      {timeAgo(r.createdAt)}
                    </T>
                  </View>
                </View>
              </Tap>
            </View>
          );
        })
      )}
    </View>
  );
}
