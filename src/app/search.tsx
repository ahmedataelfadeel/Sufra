import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, Share, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORDMARK } from '../components/Header';
import { Icon, type IconName } from '../components/Icon';
import { PlaceThumb } from '../components/PlaceSheet';
import { Avatar, T, Tap } from '../components/ui';
import { Wordmark } from '../components/Wordmark';
import { useHere } from '../data/location';
import { fmtMiles, matchedDish, matchesQuery, milesFrom, useStore } from '../data/store';
import { usePrefs } from '../data/usePrefs';
import { color, font, PAD, space } from '../theme';

type Tab = 'places' | 'people';

/** Search: spots (by name, cuisine or dish) and people (by name or @handle). */
export default function Search() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const [tab, setTab] = useState<Tab>(params.tab === 'people' ? 'people' : 'places');
  const [q, setQ] = useState('');
  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD, height: 52 }}>
        <Wordmark size={WORDMARK} />
        <Tap onPress={close} accessibilityLabel="Close search" style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: color.sunken, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={18} strokeWidth={2} />
        </Tap>
      </View>

      {/* Tabs */}
      <View style={{ flexDirection: 'row', marginTop: space.sm, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
        {([['places', 'Spots', 'pin'], ['people', 'People', 'people']] as const).map(([k, label, icon]) => {
          const on = tab === k;
          return (
            <Tap key={k} onPress={() => { setTab(k); setQ(''); }} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: 1, height: 50, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: on ? color.maroon : 'transparent', marginBottom: -1 }}>
              <Icon name={icon as IconName} size={18} color={on ? color.maroon : color.ink} strokeWidth={1.7} />
              <T style={{ fontFamily: font.semibold, fontSize: 17, color: on ? color.maroon : color.ink }}>{label}</T>
            </Tap>
          );
        })}
      </View>

      {/* Query */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, marginHorizontal: PAD, marginTop: space.lg, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong }}>
        <Icon name="search" size={20} strokeWidth={1.7} />
        <TextInput
          value={q}
          onChangeText={setQ}
          autoFocus
          autoCapitalize="none"
          placeholder={tab === 'places' ? 'Spot, cuisine or dish' : 'Name or @handle'}
          placeholderTextColor={color.inkSoft}
          style={{ flex: 1, height: 50, fontFamily: font.body, fontSize: 17, color: color.ink, outlineWidth: 0 } as object}
          accessibilityLabel={tab === 'places' ? 'Search spots' : 'Search people'}
        />
        {!!q && (
          <Tap onPress={() => setQ('')} accessibilityLabel="Clear search" style={{ width: 32, height: 32, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={16} color={color.inkSoft} strokeWidth={2} />
          </Tap>
        )}
      </View>

      {tab === 'places' ? <Places q={q} /> : <People q={q} />}
    </View>
  );
}

function Places({ q }: { q: string }) {
  const { restaurants, recents, addRecent, removeRecent, restaurant } = useStore();
  const { visible, answered } = usePrefs();
  const here = useHere();
  const results = useMemo(() => {
    const t = q.trim();
    if (!t) return [];
    return restaurants.filter((r) => (!answered || visible(r)) && matchesQuery(r, t)).sort((a, b) => milesFrom(a) - milesFrom(b)).slice(0, 30);
  }, [restaurants, q, answered, visible]);
  const open = (id: string) => {
    addRecent(id);
    router.push(`/restaurant/${id}`);
  };

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: space.xxxl }}>
      {/* Where */}
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, marginHorizontal: PAD, marginTop: space.sm, paddingHorizontal: 14, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong }}>
        <Icon name="navigateFill" size={18} color={color.maroon} />
        <T style={{ flex: 1, fontSize: 17 }}>{here.coords ? 'Near you' : 'Near USC, Los Angeles'}</T>
      </View>

      {/* Shortcuts */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
        {([
          ['Map', 'map', () => router.push('/explore')],
          ['Trending', 'trend', () => router.push({ pathname: '/friends', params: { scope: 'all' } })],
          ['Friends’ picks', 'people', () => router.push('/friends')],
          ['Saved', 'bookmark', () => router.push('/list/want')],
        ] as const).map(([label, icon, go]) => (
          <Tap key={label} onPress={go} accessibilityLabel={label} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 16, borderRadius: 19, borderWidth: 1, borderColor: color.lineStrong }}>
            <Icon name={icon as IconName} size={14} strokeWidth={1.8} />
            <T style={{ fontFamily: font.medium, fontSize: 15 }}>{label}</T>
          </Tap>
        ))}
      </ScrollView>

      {q.trim() ? (
        results.length ? (
          results.map((r) => {
            const dish = matchedDish(r, q);
            return (
              <Tap key={r.id} onPress={() => open(r.id)} accessibilityLabel={`Open ${r.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 10 }}>
                <PlaceThumb place={r} size={48} rounded={8} />
                <View style={{ flex: 1 }}>
                  <T numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 17 }}>{r.name}</T>
                  <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>{dish ? `Has ${dish} · ` : ''}{r.cuisine} · {r.neighborhood} · {fmtMiles(milesFrom(r))}</T>
                </View>
              </Tap>
            );
          })
        ) : (
          <T style={{ padding: PAD, fontSize: 15, color: color.inkSoft }}>No halal spots match “{q.trim()}” within your standard.</T>
        )
      ) : (
        <>
          <T style={{ paddingHorizontal: PAD, marginTop: space.xl, marginBottom: space.xs, fontFamily: font.bold, fontSize: 20 }}>Recent</T>
          {(recents ?? []).length === 0 ? (
            <T style={{ paddingHorizontal: PAD, fontSize: 15, color: color.inkSoft }}>Spots you open from search show up here.</T>
          ) : (
            (recents ?? []).map((id) => {
              const r = restaurant(id);
              if (!r) return null;
              return (
                <View key={id} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingLeft: PAD, paddingRight: PAD - 10, paddingVertical: 8, borderBottomWidth: 1, borderBottomColor: color.line }}>
                  <Icon name="clock" size={20} color={color.inkSoft} strokeWidth={1.6} />
                  <Tap onPress={() => open(id)} accessibilityLabel={`Open ${r.name}`} style={{ flex: 1 }}>
                    <T numberOfLines={1} style={{ fontSize: 17 }}>{r.name}</T>
                    <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>{r.neighborhood}</T>
                  </Tap>
                  <Tap onPress={() => removeRecent(id)} accessibilityLabel={`Remove ${r.name} from recent`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="close" size={16} color={color.inkSoft} strokeWidth={1.8} />
                  </Tap>
                </View>
              );
            })
          )}
        </>
      )}
    </ScrollView>
  );
}

function People({ q }: { q: string }) {
  const { users, me, relation, requestFriend, cancelRequest, acceptRequest, hiddenSuggestions, hideSuggestion } = useStore();
  const t = q.trim().toLowerCase().replace(/^@/, '');
  const matches = useMemo(() => users.filter((u) => u.id !== me.id && t && (u.name.toLowerCase().includes(t) || u.handle.toLowerCase().includes(t))), [users, me.id, t]);
  const suggested = users.filter((u) => u.id !== me.id && relation(u.id) !== 'friend' && !(hiddenSuggestions ?? []).includes(u.id));

  const action = (id: string) => {
    const rel = relation(id);
    return rel === 'none' ? { label: 'Add friend', go: () => requestFriend(id), solid: true }
      : rel === 'incoming' ? { label: 'Accept', go: () => acceptRequest(id), solid: true }
      : rel === 'outgoing' ? { label: 'Requested', go: () => cancelRequest(id), solid: false }
      : { label: 'Friends', go: () => router.push(`/user/${id}`), solid: false };
  };
  const invite = () => Share.share({ message: 'Join me on Sufra, where friends rate halal spots.' }).catch(() => {});

  return (
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: space.xxxl }}>
      {t ? (
        matches.length ? (
          matches.map((u) => {
            const a = action(u.id);
            return (
              <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 10 }}>
                <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar user={u} size={44} />
                  <View style={{ flex: 1 }}>
                    <T numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 17 }}>{u.name}</T>
                    <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>@{u.handle}</T>
                  </View>
                </Tap>
                <Pill {...a} name={u.name} />
              </View>
            );
          })
        ) : (
          <T style={{ padding: PAD, fontSize: 15, color: color.inkSoft }}>Nobody on Sufra matches “{q.trim()}”.</T>
        )
      ) : (
        <>
          {/* Invite */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14, marginHorizontal: PAD, marginTop: space.lg, padding: 14, borderRadius: 12, backgroundColor: color.sunken }}>
            <View style={{ width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" size={20} color={color.maroon} strokeWidth={1.7} />
            </View>
            <T style={{ flex: 1, fontSize: 16, lineHeight: 21 }}>Bring your people. Sufra only works with friends.</T>
            <Tap onPress={invite} accessibilityLabel="Invite friends" style={{ height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.maroon, justifyContent: 'center' }}>
              <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.white }}>Invite</T>
            </Tap>
          </View>

          <T style={{ paddingHorizontal: PAD, marginTop: space.xl, fontFamily: font.bold, fontSize: 20 }}>People you might know</T>
          {suggested.length === 0 ? (
            <T style={{ paddingHorizontal: PAD, marginTop: space.sm, fontSize: 15, color: color.inkSoft }}>No suggestions right now.</T>
          ) : (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.md }} contentContainerStyle={{ paddingHorizontal: PAD, gap: 12 }}>
              {suggested.map((u) => {
                const a = action(u.id);
                return (
                  <View key={u.id} style={{ width: 170, alignItems: 'center', padding: 14, paddingTop: 18, borderRadius: 12, borderWidth: 1, borderColor: color.lineStrong }}>
                    <Tap onPress={() => hideSuggestion(u.id)} accessibilityLabel={`Hide ${u.name}`} style={{ position: 'absolute', top: 4, right: 4, width: 36, height: 36, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="close" size={15} color={color.inkSoft} strokeWidth={1.8} />
                    </Tap>
                    <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} style={{ alignItems: 'center' }}>
                      <Avatar user={u} size={88} />
                      <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 17, marginTop: 10 }}>{u.name}</T>
                      <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>@{u.handle}</T>
                    </Tap>
                    <View style={{ marginTop: 12, alignSelf: 'stretch' }}>
                      <Pill {...a} name={u.name} stretch />
                    </View>
                  </View>
                );
              })}
            </ScrollView>
          )}
        </>
      )}
    </ScrollView>
  );
}

function Pill({ label, go, solid, name, stretch }: { label: string; go: () => void; solid: boolean; name: string; stretch?: boolean }) {
  return (
    <Tap onPress={go} accessibilityLabel={label === 'Requested' ? `Cancel request to ${name}` : `${label}, ${name}`} style={{ height: 38, minWidth: stretch ? undefined : 104, paddingHorizontal: 14, borderRadius: 19, alignItems: 'center', justifyContent: 'center', backgroundColor: solid ? color.maroon : color.paper, borderWidth: solid ? 0 : 1, borderColor: color.lineStrong }}>
      <T style={{ fontFamily: font.semibold, fontSize: 15, color: solid ? color.white : color.ink }}>{label}</T>
    </Tap>
  );
}
