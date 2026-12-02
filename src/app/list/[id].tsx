import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { CommunityLine, PlaceThumb } from '../../components/PlaceSheet';
import { AvatarStack, T, Tap } from '../../components/ui';
import { fmtMiles, matchesQuery, milesFrom, useStore } from '../../data/store';
import { usePrefs } from '../../data/usePrefs';
import { color, font, space } from '../../theme';

const PAD = 18;

/** One list. "want" is your built-in Want to try list. */
export default function ListDetail() {
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { me, lists, wantToTry, toggleWant, toggleInList, restaurant, restaurants, user } = useStore();
  const { visible, answered } = usePrefs();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');

  const isWant = id === 'want';
  const list = isWant ? undefined : (lists ?? []).find((l) => l.id === id);
  // You only see a list you own or that a friend shared with you.
  const allowed = isWant || (list && (list.ownerId === me.id || list.collaborators.includes(me.id)));
  const placeIds = isWant ? wantToTry[me.id] ?? [] : list?.placeIds ?? [];
  const toggle = (rid: string) => (isWant ? toggleWant(rid) : toggleInList(id!, rid));
  const name = isWant ? 'Want to try' : list?.name ?? 'List';
  const people = list ? [list.ownerId, ...list.collaborators].filter((x) => x !== me.id).map(user) : [];

  const candidates = useMemo(
    () => restaurants.filter((r) => (!answered || visible(r)) && (!q.trim() || matchesQuery(r, q))).sort((a, b) => milesFrom(a) - milesFrom(b)).slice(0, 40),
    [restaurants, answered, visible, q],
  );

  const back = () => (router.canGoBack() ? router.back() : router.replace('/lists'));

  if (!allowed) {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + 4 }}>
        <BackBar onBack={back} />
        <View style={{ padding: PAD }}>
          <T style={{ fontFamily: font.bold, fontSize: 22 }}>This list isn’t available</T>
          <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 6 }}>It may be private, or it was removed.</T>
        </View>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + space.xxxl }}>
        <BackBar onBack={back} />
        <View style={{ paddingHorizontal: PAD, marginTop: space.sm }}>
          <T style={{ fontFamily: font.extrabold, fontSize: 32, lineHeight: 38, letterSpacing: -0.7 }}>{name}</T>
          {!!list?.description && <T style={{ fontSize: 16, lineHeight: 22, color: color.inkSoft, marginTop: 4 }}>{list.description}</T>}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
            <Icon name={list?.privacy === 'shared' ? 'people' : 'lock'} size={16} color={color.inkSoft} strokeWidth={1.7} />
            <T style={{ fontSize: 15, color: color.inkSoft }}>
              {placeIds.length} {placeIds.length === 1 ? 'spot' : 'spots'} · {list?.privacy === 'shared' ? 'Shared' : 'Private, only you'}
            </T>
            {people.length > 0 && <AvatarStack users={people} size={24} />}
          </View>
        </View>

        <Tap onPress={() => setAdding(true)} accessibilityLabel="Add spots" style={{ height: 48, marginHorizontal: PAD, marginTop: space.lg, borderRadius: 12, borderWidth: 1.5, borderColor: color.maroon, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
          <Icon name="plus" size={18} color={color.maroon} strokeWidth={2} />
          <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>Add spots</T>
        </Tap>

        {placeIds.length === 0 ? (
          <View style={{ marginHorizontal: PAD, marginTop: space.lg, padding: 20, borderRadius: 12, backgroundColor: color.sunken }}>
            <T style={{ fontFamily: font.bold, fontSize: 18 }}>Nothing here yet</T>
            <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 4 }}>Tap Add spots to start this list.</T>
          </View>
        ) : (
          <View style={{ marginTop: space.md }}>
            {placeIds.map((rid, i) => {
              const p = restaurant(rid);
              if (!p) return null;
              return (
                <View key={rid} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: PAD, paddingVertical: 12, borderTopWidth: i ? 1 : 0, borderTopColor: color.line }}>
                  <Tap onPress={() => router.push(`/restaurant/${rid}`)} accessibilityLabel={`Open ${p.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
                    <PlaceThumb place={p} size={64} />
                    <View style={{ flex: 1 }}>
                      <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 17 }}>{p.name}</T>
                      <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>{p.cuisine} · {p.neighborhood} · {fmtMiles(milesFrom(p))}</T>
                      <CommunityLine place={p} />
                    </View>
                  </Tap>
                  <Tap onPress={() => toggle(rid)} accessibilityLabel={`Remove ${p.name} from ${name}`} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="close" size={18} color={color.inkSoft} strokeWidth={1.8} />
                  </Tap>
                </View>
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Add spots */}
      <Modal visible={adding} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setAdding(false)}>
        <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: space.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 48 }}>
            <T style={{ flex: 1, fontFamily: font.bold, fontSize: 20 }}>Add to {name}</T>
            <Tap onPress={() => setAdding(false)} accessibilityLabel="Done" style={{ height: 44, justifyContent: 'center', paddingLeft: 12 }}>
              <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>Done</T>
            </Tap>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: PAD, paddingHorizontal: 14, borderRadius: 12, backgroundColor: color.sunken }}>
            <Icon name="search" size={19} strokeWidth={1.7} />
            <TextInput value={q} onChangeText={setQ} placeholder="Search a spot or dish" placeholderTextColor={color.inkSoft} style={{ flex: 1, height: 44, fontFamily: font.body, fontSize: 16, color: color.ink, outlineWidth: 0 } as object} />
          </View>
          <ScrollView contentContainerStyle={{ paddingBottom: space.xxxl, paddingTop: space.sm }}>
            {candidates.length === 0 && <T style={{ padding: PAD, fontSize: 15, color: color.inkSoft }}>No halal spots match that search.</T>}
            {candidates.map((p) => {
              const inList = placeIds.includes(p.id);
              return (
                <Tap key={p.id} onPress={() => toggle(p.id)} accessibilityLabel={`${inList ? 'Remove' : 'Add'} ${p.name}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: PAD, paddingVertical: 10 }}>
                  <PlaceThumb place={p} size={52} rounded={8} />
                  <View style={{ flex: 1 }}>
                    <T numberOfLines={1} style={{ fontFamily: font.semibold, fontSize: 16 }}>{p.name}</T>
                    <T numberOfLines={1} style={{ fontSize: 14, color: color.inkSoft }}>{p.cuisine} · {fmtMiles(milesFrom(p))}</T>
                  </View>
                  <View style={{ width: 32, height: 32, borderRadius: 16, alignItems: 'center', justifyContent: 'center', backgroundColor: inList ? color.maroon : color.paper, borderWidth: inList ? 0 : 1.5, borderColor: color.lineStrong }}>
                    <Icon name={inList ? 'check' : 'plus'} size={16} color={inList ? color.white : color.ink} strokeWidth={2} />
                  </View>
                </Tap>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </View>
  );
}

function BackBar({ onBack }: { onBack: () => void }) {
  return (
    <View style={{ height: 52, justifyContent: 'center', paddingHorizontal: PAD - 8 }}>
      <Tap onPress={onBack} accessibilityLabel="Back to Lists" style={{ height: 44, alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
        <Icon name="arrowLeft" size={22} strokeWidth={1.8} />
        <T style={{ fontFamily: font.semibold, fontSize: 17 }}>Lists</T>
      </Tap>
    </View>
  );
}
