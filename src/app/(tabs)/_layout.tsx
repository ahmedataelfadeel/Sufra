import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../components/Icon';
import { T, Tap } from '../../components/ui';
import { useStore } from '../../data/store';
import { color, font, space } from '../../theme';

// Home, Explore, Lists, Profile. Ranking starts from a restaurant page ("Rank it").
const items: { name: string; label: string; icon: IconName; on?: IconName }[] = [
  { name: 'index', label: 'Home', icon: 'home', on: 'homeFill' },
  { name: 'explore', label: 'Explore', icon: 'search' },
  { name: 'lists', label: 'Lists', icon: 'bookmark', on: 'bookmarkFill' },
  { name: 'me', label: 'Profile', icon: 'person' },
];

export default function TabsLayout() {
  const { ready, prefs } = useStore();
  // First open: ask for the halal standard before showing any places.
  if (ready && prefs == null) return <Redirect href="/welcome" />;
  return (
    <Tabs screenOptions={{ headerShown: false, sceneStyle: { backgroundColor: color.paper } }} tabBar={(props) => <TabBar {...props} />}>
      {items.map((i) => (
        <Tabs.Screen key={i.name} name={i.name} />
      ))}
    </Tabs>
  );
}

// Four destinations plus a "rate" action in the middle. The action is a
// button, not a tab, because it opens a sheet rather than a place.
function TabBar({ state, navigateToTab }: { state: { index: number; routes: { name: string; key: string }[] }; navigateToTab: (routeKey: string) => void }) {
  const insets = useSafeAreaInsets();
  const current = state.routes[state.index]?.name;
  const tab = (i: (typeof items)[number]) => {
    const on = current === i.name;
    return (
      <Tap key={i.name} haptic onPress={() => {
          const route = state.routes.find((r) => r.name === i.name);
          if (route) navigateToTab(route.key);
        }} style={{ flex: 1, alignItems: 'center', paddingTop: 10, minHeight: 52 }} accessibilityLabel={on ? `${i.label}, selected` : i.label}>
        <Icon name={on && i.on ? i.on : i.icon} size={25} color={on ? color.maroon : color.ink} strokeWidth={on ? 1.9 : 1.6} />
        <T v="caption" style={{ marginTop: 3, fontSize: 13, lineHeight: 16, fontFamily: on ? font.semibold : font.body, color: on ? color.maroon : color.ink }}>
          {i.label}
        </T>
      </Tap>
    );
  };
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.paper, borderTopWidth: 1, borderTopColor: color.lineStrong, paddingBottom: Math.max(insets.bottom, space.sm) }}>
      {items.map(tab)}
    </View>
  );
}
