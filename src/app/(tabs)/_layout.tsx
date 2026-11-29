import { Redirect, router } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../components/Icon';
import { T, Tap } from '../../components/ui';
import { useStore } from '../../data/store';
import { color, font, space } from '../../theme';

// Feed, Your lists, [Rank], Map, Profile
const items: { name: string; label: string; icon: IconName }[] = [
  { name: 'index', label: 'Feed', icon: 'home' },
  { name: 'lists', label: 'Your lists', icon: 'lists' },
  { name: 'explore', label: 'Map', icon: 'map' },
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
        }} style={{ flex: 1, alignItems: 'center', paddingTop: 12 }} accessibilityLabel={i.label}>
        <Icon name={i.icon} size={24} color={on ? color.maroon : color.inkSoft} strokeWidth={on ? 2 : 1.6} />
        <T v="caption" style={{ marginTop: 4, fontSize: 11, lineHeight: 14, fontFamily: on ? font.bold : font.medium, color: on ? color.maroon : color.inkSoft }}>
          {i.label}
        </T>
      </Tap>
    );
  };
  return (
    <View style={{ flexDirection: 'row', backgroundColor: color.white, borderTopWidth: 1, borderTopColor: color.line, paddingBottom: Math.max(insets.bottom, space.sm) }}>
      {items.slice(0, 2).map(tab)}
      <Tap haptic onPress={() => router.push('/rate')} accessibilityLabel="Rank a place" style={{ flex: 1, alignItems: 'center', paddingTop: 6 }}>
        <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="plus" size={22} color={color.white} strokeWidth={2.2} />
        </View>
        <T v="caption" style={{ marginTop: 2, fontSize: 11, lineHeight: 14, fontFamily: font.medium, color: color.inkSoft }}>
          Rank
        </T>
      </Tap>
      {items.slice(2).map(tab)}
    </View>
  );
}
