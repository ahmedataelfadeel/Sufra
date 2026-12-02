import { router, useLocalSearchParams } from 'expo-router';
import { FlatList, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { BackBar, PageTitle } from '../components/Header';
import { Icon } from '../components/Icon';
import { PlaceRow } from '../components/PlaceRow';
import { T, Tap } from '../components/ui';
import { useBuzzing } from '../data/useBuzzing';
import { color, font, space, PAD } from '../theme';

/** "See all" from the feed: every place your friends rated this week. */
export default function FriendsThisWeek() {
  const insets = useSafeAreaInsets();
  const trending = useLocalSearchParams<{ scope?: string }>().scope === 'all';
  const places = useBuzzing(100, 7, trending);
  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top }}>
      <BackBar label="Home" />
      <PageTitle title={trending ? 'Trending this week' : 'Where friends ate this week'} style={{ paddingHorizontal: PAD, marginTop: space.xs, marginBottom: space.md }} />
      <FlatList
        data={places}
        keyExtractor={(x) => x.place.id}
        ItemSeparatorComponent={() => <View style={{ height: 1, marginHorizontal: 20, backgroundColor: color.line }} />}
        renderItem={({ item }) => <PlaceRow place={item.place} subtitle={`${item.place.cuisine} · ${item.place.neighborhood} · ${item.friends.length} ${trending ? (item.friends.length === 1 ? 'person' : 'people') : item.friends.length === 1 ? 'friend' : 'friends'}`} />}
        ListEmptyComponent={<T v="small" style={{ padding: 20 }}>{trending ? 'Nobody has rated a place this week.' : 'None of your friends have rated a place this week.'}</T>}
      />
    </View>
  );
}
