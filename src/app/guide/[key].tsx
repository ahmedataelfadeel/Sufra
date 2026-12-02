import { router, useLocalSearchParams } from 'expo-router';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar, PageTitle } from '../../components/Header';
import { Icon } from '../../components/Icon';
import { CommunityLine, PlaceThumb } from '../../components/PlaceSheet';
import { T, Tap } from '../../components/ui';
import { useGuides } from '../../data/guides';
import { fmtMiles, milesFrom, useStore } from '../../data/store';
import { color, font, PAD, space } from '../../theme';

/** One halal guide: real places near you, and which ones you've been to. */
export default function GuideScreen() {
  const insets = useSafeAreaInsets();
  const { key } = useLocalSearchParams<{ key: string }>();
  const { ratings, me, wantToTry, toggleWant } = useStore();
  const guide = useGuides().find((g) => g.key === key);
  const mine = new Set(ratings.filter((r) => r.userId === me.id).map((r) => r.restaurantId));
  const saved = wantToTry[me.id] ?? [];

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + space.xxxl }}>
      <BackBar label="Feed" />
      {!guide ? (
        <PageTitle title="Guide not found" style={{ paddingHorizontal: PAD }} />
      ) : (
        <>
          <PageTitle title={guide.title} sub={`You’ve been to ${guide.been} of ${guide.places.length}`} style={{ paddingHorizontal: PAD, marginTop: space.xs }} />
          <T style={{ paddingHorizontal: PAD, marginTop: space.sm, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>Made from halal places near you that fit your standard. Nobody paid to be here.</T>
          <View style={{ marginTop: space.md }}>
            {guide.places.map((p, i) => {
              const been = mine.has(p.id);
              const on = saved.includes(p.id);
              return (
                <View key={p.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
                  <T style={{ width: 22, fontFamily: font.mono, fontSize: 15, color: color.inkSoft }}>{i + 1}</T>
                  <Tap onPress={() => router.push(`/restaurant/${p.id}`)} accessibilityLabel={`Open ${p.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <PlaceThumb place={p} size={56} />
                    <View style={{ flex: 1 }}>
                      <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 17 }}>{p.name}</T>
                      <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>{p.cuisine} · {p.neighborhood} · {fmtMiles(milesFrom(p))}</T>
                      {been ? <T style={{ fontSize: 14, fontFamily: font.semibold, color: color.maroon }}>✓ You’ve been</T> : <CommunityLine place={p} />}
                    </View>
                  </Tap>
                  <Tap haptic onPress={() => toggleWant(p.id)} accessibilityLabel={on ? `Saved ${p.name}` : `Save ${p.name} to want to try`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name={on ? 'bookmarkFill' : 'bookmark'} size={21} color={on ? color.maroon : color.ink} strokeWidth={1.6} />
                  </Tap>
                </View>
              );
            })}
          </View>
        </>
      )}
    </ScrollView>
  );
}
