import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { WORDMARK } from '../components/Header';
import { Icon, type IconName } from '../components/Icon';
import { PlaceThumb } from '../components/PlaceSheet';
import { Avatar, T, Tap } from '../components/ui';
import { Wordmark } from '../components/Wordmark';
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
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 46, marginHorizontal: PAD, marginTop: space.md, paddingHorizontal: 14, borderRadius: 10, backgroundColor: color.sunken }}>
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
  const { users, me, relation, requestFriend, cancelRequest, acceptRequest } = useStore();
  const t = q.trim().toLowerCase().replace(/^@/, '');
  const matches = useMemo(() => users.filter((u) => u.id !== me.id && t && (u.name.toLowerCase().includes(t) || u.handle.toLowerCase().includes(t))), [users, me.id, t]);
  const suggested = users.filter((u) => u.id !== me.id && relation(u.id) !== 'friend');

  const action = (id: string) => {
    const rel = relation(id);
    return rel === 'none' ? { label: 'Add friend', go: () => requestFriend(id), solid: true }
      : rel === 'incoming' ? { label: 'Accept', go: () => acceptRequest(id), solid: true }
      : rel === 'outgoing' ? { label: 'Requested', go: () => cancelRequest(id), solid: false }
      : { label: 'Friends', go: () => router.push(`/user/${id}`), solid: false };
  };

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
          <T style={{ paddingHorizontal: PAD, marginTop: space.lg, marginBottom: space.xs, fontFamily: font.semibold, fontSize: 15, color: color.inkSoft }}>People you may know</T>
          {suggested.length === 0 ? (
            <T style={{ paddingHorizontal: PAD, fontSize: 15, color: color.inkSoft }}>No suggestions right now.</T>
          ) : (
            suggested.map((u) => (
              <View key={u.id} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: PAD, paddingVertical: 10 }}>
                <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                  <Avatar user={u} size={44} />
                  <View style={{ flex: 1 }}>
                    <T numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 16 }}>{u.name}</T>
                    <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>@{u.handle}</T>
                  </View>
                </Tap>
                <Pill {...action(u.id)} name={u.name} />
              </View>
            ))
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
