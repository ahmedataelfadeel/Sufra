import { router } from 'expo-router';
import { ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { T, Tap } from '../components/ui';
import { OPEN_PREFS, useStore } from '../data/store';
import { color, font, space } from '../theme';

const PAD = 18;
const TOGGLES = [
  { key: 'zabihaOnly', label: 'Zabiha only' },
  { key: 'handSlaughterOnly', label: 'Hand-slaughtered only' },
  { key: 'noPork', label: 'Skip places that serve pork' },
  { key: 'noAlcohol', label: 'Skip places that serve alcohol' },
  { key: 'noCrossContamination', label: 'No cross-contamination' },
  { key: 'strict', label: 'Hide places with unconfirmed details' },
] as const;

/** Profile settings. Your halal standard lives here and nowhere else. */
export default function Settings() {
  const insets = useSafeAreaInsets();
  const { prefs, setPrefs, reset } = useStore();
  const p = prefs ?? OPEN_PREFS;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingTop: insets.top + space.xs, paddingBottom: space.xxxl }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: PAD - 10 }}>
        <Tap onPress={() => router.back()} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrowLeft" size={24} strokeWidth={1.8} />
        </Tap>
        <T style={{ flex: 1, textAlign: 'center', fontFamily: font.bold, fontSize: 21, marginRight: 44 }}>Settings</T>
      </View>

      <View style={{ paddingHorizontal: PAD, marginTop: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <Icon name="shield" size={18} color={color.maroon} />
          <T style={{ flex: 1, fontFamily: font.bold, fontSize: 18 }}>Your halal standard</T>
        </View>
        <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft, marginTop: 4 }}>Explore, search and the map only show places that fit this.</T>
        {TOGGLES.map((t) => (
          <View key={t.key} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 52, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
            <T style={{ flex: 1, fontSize: 16 }}>{t.label}</T>
            <Switch value={p[t.key]} onValueChange={(v) => setPrefs({ ...p, [t.key]: v })} accessibilityLabel={t.label} trackColor={{ true: color.maroon, false: color.lineStrong }} thumbColor={color.white} {...({ activeThumbColor: color.white } as object)} />
          </View>
        ))}
        <Tap onPress={() => router.push({ pathname: '/welcome', params: { edit: '1' } })} style={{ height: 48, justifyContent: 'center' }}>
          <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Choose which halal sources you trust →</T>
        </Tap>
      </View>

      <View style={{ paddingHorizontal: PAD, marginTop: space.xl }}>
        <T style={{ fontFamily: font.bold, fontSize: 18 }}>Friends</T>
        <Tap onPress={() => router.push('/people')} style={{ height: 48, justifyContent: 'center' }}>
          <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Find friends →</T>
        </Tap>
      </View>

      <View style={{ paddingHorizontal: PAD, marginTop: space.xl, gap: space.sm }}>
        <T style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>Restaurants are real LA spots with sourced halal info. Other people, their ratings and reviews are demo content.</T>
        <Tap onPress={reset} style={{ height: 44, justifyContent: 'center' }}>
          <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.maroon }}>Reset demo data</T>
        </Tap>
      </View>
    </ScrollView>
  );
}
