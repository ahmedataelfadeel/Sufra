import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon, type IconName } from '../../components/Icon';
import { Mosaic } from '../../components/Mosaic';
import { AvatarStack, T, Tap } from '../../components/ui';
import { Wordmark } from '../../components/Wordmark';
import { useStore } from '../../data/store';
import { color, font, space } from '../../theme';

const PAD = 18;

export type ListSummary = { id: string; name: string; placeIds: string[]; privacy: 'private' | 'shared'; collaborators: string[]; ownerId: string; icon: IconName };

/** Your lists: "Want to try", lists you made, and lists friends shared with you. */
export function useListSummaries() {
  const { me, wantToTry, lists } = useStore();
  const want: ListSummary = { id: 'want', name: 'Want to try', placeIds: wantToTry[me.id] ?? [], privacy: 'private', collaborators: [], ownerId: me.id, icon: 'bookmark' };
  const all = (lists ?? []).map((l): ListSummary => ({ ...l, icon: l.privacy === 'shared' ? 'people' : 'lists' }));
  return {
    mine: [want, ...all.filter((l) => l.ownerId === me.id)],
    shared: all.filter((l) => l.ownerId !== me.id && l.collaborators.includes(me.id)),
  };
}

export default function Lists() {
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ tab?: string }>();
  const { user } = useStore();
  const { mine, shared } = useListSummaries();
  const [tab, setTab] = useState<'mine' | 'shared'>('mine');
  // Old links: lists?tab=want / board
  useEffect(() => {
    if (params.tab === 'board') router.push('/leaderboard');
    else if (params.tab === 'want') router.push('/list/want');
  }, [params.tab]);
  const rows = tab === 'mine' ? mine : shared;
  const create = () => router.push('/new-list');

  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingTop: insets.top + space.sm, paddingBottom: space.xxxl }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', paddingHorizontal: PAD }}>
        <View style={{ flex: 1 }}>
          <Wordmark size={30} />
          <T style={{ fontFamily: font.extrabold, fontSize: 34, lineHeight: 40, letterSpacing: -0.8, marginTop: space.sm }}>Your lists</T>
          <T style={{ fontSize: 17, lineHeight: 23, color: color.inkSoft }}>Good spots, kept close.</T>
        </View>
        <Tap onPress={create} accessibilityLabel="New list" style={{ width: 44, height: 44, borderRadius: 10, borderWidth: 1.5, borderColor: color.maroon, alignItems: 'center', justifyContent: 'center', marginTop: space.sm }}>
          <Icon name="plus" size={22} color={color.maroon} strokeWidth={1.9} />
        </Tap>
      </View>

      {/* Leaderboard entry */}
      <Tap onPress={() => router.push('/leaderboard')} accessibilityLabel="Friends leaderboard. See who’s been exploring" style={{ flexDirection: 'row', alignItems: 'center', gap: 16, marginHorizontal: PAD, marginTop: space.lg, minHeight: 80, paddingHorizontal: 20, paddingVertical: 14, borderRadius: 12, backgroundColor: color.maroon }}>
        <Icon name="trophy" size={34} color={color.mustard} strokeWidth={1.8} />
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 25, color: color.white }}>Friends leaderboard</T>
          <T style={{ fontSize: 15, lineHeight: 20, color: 'rgba(255,255,255,0.9)' }}>See who’s been exploring</T>
        </View>
        <Icon name="arrowRight" size={22} color={color.white} strokeWidth={1.8} />
      </Tap>

      {/* Tabs */}
      <View style={{ flexDirection: 'row', marginHorizontal: PAD, marginTop: space.md, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
        {([['mine', 'My lists'], ['shared', 'Shared with me']] as const).map(([k, label]) => {
          const on = tab === k;
          return (
            <Tap key={k} onPress={() => setTab(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ height: 48, paddingHorizontal: 18, marginRight: 18, justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: on ? color.maroon : 'transparent', marginBottom: -1 }}>
              <T style={{ fontFamily: on ? font.semibold : font.body, fontSize: 17, color: on ? color.maroon : color.ink }}>{label}</T>
            </Tap>
          );
        })}
      </View>

      {/* Collections */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, marginTop: space.lg }}>
        <T style={{ flex: 1, fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 }}>{tab === 'mine' ? 'Your collections' : 'From your friends'}</T>
        {tab === 'mine' && (
          <Tap onPress={create} accessibilityLabel="New list" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Icon name="plus" size={16} color={color.maroon} strokeWidth={2} />
            <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>New list</T>
          </Tap>
        )}
      </View>

      {rows.length === 0 ? (
        <T style={{ paddingHorizontal: PAD, paddingVertical: space.xl, fontSize: 15, lineHeight: 21, color: color.inkSoft }}>
          {tab === 'shared' ? 'When a friend shares a list with you, it shows up here. Only friends can share lists with you.' : 'Make a list to keep good spots close.'}
        </T>
      ) : (
        <View style={{ paddingHorizontal: PAD }}>
          {rows.map((l, i) => {
            const people = l.collaborators.map(user);
            const meta = [`${l.placeIds.length} ${l.placeIds.length === 1 ? 'spot' : 'spots'}`, l.privacy === 'shared' ? 'Shared' : 'Private', tab === 'shared' ? `by ${user(l.ownerId).name.split(' ')[0]}` : null].filter(Boolean).join(' · ');
            return (
              <Tap key={l.id} onPress={() => router.push(`/list/${l.id}`)} accessibilityLabel={`${l.name}, ${meta}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 14, borderTopWidth: i ? 1 : 0, borderTopColor: color.lineStrong }}>
                <Mosaic placeIds={l.placeIds} size={118} />
                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: 8 }}>
                    <View style={{ marginTop: 2 }}>
                      <Icon name={l.icon} size={20} color={color.ink} strokeWidth={1.7} />
                    </View>
                    <T numberOfLines={2} style={{ flex: 1, fontFamily: font.bold, fontSize: 19, lineHeight: 24 }}>{l.name}</T>
                  </View>
                  <T style={{ fontSize: 16, lineHeight: 22, color: color.inkSoft, marginTop: 4 }}>{meta}</T>
                  {people.length > 0 && (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 8 }}>
                      <AvatarStack users={people} size={28} />
                      <T style={{ fontSize: 14, color: color.inkSoft }}>{people.length} {people.length === 1 ? 'collaborator' : 'collaborators'}</T>
                    </View>
                  )}
                </View>
                <Icon name="chevronRight" size={20} color={color.ink} strokeWidth={1.7} />
              </Tap>
            );
          })}
        </View>
      )}

      {/* Create prompt */}
      {tab === 'mine' && (
        <Tap onPress={create} accessibilityLabel="Create a list" style={{ flexDirection: 'row', gap: 16, marginHorizontal: PAD, marginTop: space.md, padding: 20, borderRadius: 12, backgroundColor: color.sunken }}>
          <View style={{ width: 40, height: 40, borderRadius: 8, borderWidth: 1.5, borderColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="plus" size={20} color={color.maroon} strokeWidth={1.9} />
          </View>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 23 }}>Make a list for your next meal</T>
            <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>A neighborhood, a craving, or your people.</T>
            <T style={{ fontFamily: font.semibold, fontSize: 16, color: color.maroon, marginTop: 8 }}>Create a list →</T>
          </View>
        </Tap>
      )}
    </ScrollView>
  );
}
