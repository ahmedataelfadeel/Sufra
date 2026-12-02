import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../components/Icon';
import { T, Tap } from '../../components/ui';
import { Avatar } from '../../components/ui';
import { useStore } from '../../data/store';
import { router } from 'expo-router';
import { color, font, space } from '../../theme';

// Feed, Lists, [+ rate], Explore, Profile.
const items: { name: string; label: string; icon: IconName; on?: IconName }[] = [
  { name: 'index', label: 'Feed', icon: 'feed' },
  { name: 'lists', label: 'Lists', icon: 'list' },
  { name: 'explore', label: 'Explore', icon: 'pin' },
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
  const { me } = useStore();
  const current = state.routes[state.index]?.name;
  const tab = (i: (typeof items)[number]) => {
    const on = current === i.name;
    return (
      <Tap key={i.name} haptic onPress={() => {
          const route = state.routes.find((r) => r.name === i.name);
          if (route) navigateToTab(route.key);
        }} style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 52, marginHorizontal: 3, borderRadius: 26, backgroundColor: on ? color.sunken : 'transparent' }} accessibilityLabel={on ? `${i.label}, selected` : i.label}>
        {i.name === 'me' ? (
          <View style={{ width: 28, height: 28, borderRadius: 14, borderWidth: on ? 2 : 0, borderColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <Avatar user={me} size={on ? 22 : 26} />
          </View>
        ) : (
          <Icon name={on && i.on ? i.on : i.icon} size={25} color={on ? color.maroon : color.ink} strokeWidth={on ? 1.9 : 1.6} />
        )}
        <T v="caption" style={{ marginTop: 2, fontSize: 11, lineHeight: 14, fontFamily: on ? font.semibold : font.body, color: on ? color.maroon : color.ink }}>
          {i.label}
        </T>
      </Tap>
    );
  };
  return (
    <View style={{ backgroundColor: color.paper, paddingHorizontal: 14, paddingTop: 6, paddingBottom: Math.max(insets.bottom, space.sm) }}>
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 64, borderRadius: 32, backgroundColor: color.paper, borderWidth: 1, borderColor: color.line, boxShadow: '0 4px 18px rgba(25,25,23,0.12)' } as object}>
      {items.slice(0, 2).map(tab)}
      <Tap haptic onPress={() => router.push('/rate')} accessibilityLabel="Rate a spot" style={{ flex: 1, alignItems: 'center', justifyContent: 'center', height: 52 }}>
        <View style={{ width: 48, height: 48, borderRadius: 24, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(116,59,41,0.35)' } as object}>
          <Icon name="plus" size={24} color={color.white} strokeWidth={2.2} />
        </View>
      </Tap>
      {items.slice(2).map(tab)}
    </View>
    </View>
  );
}
