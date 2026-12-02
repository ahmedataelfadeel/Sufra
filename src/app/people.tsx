import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Avatar, T, Tap } from '../components/ui';
import { useStore } from '../data/store';
import { color, font, PAD, space } from '../theme';

/** Find people and send friend requests. Nothing of theirs is shown until you're friends. */
export default function People() {
  const insets = useSafeAreaInsets();
  const { users, me, relation, requestFriend, cancelRequest, acceptRequest } = useStore();
  const [q, setQ] = useState('');
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return users.filter((u) => u.id !== me.id && (!t || u.name.toLowerCase().includes(t) || u.handle.toLowerCase().includes(t)));
  }, [users, me.id, q]);

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: PAD - 10, height: 56 }}>
        <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrowLeft" size={24} strokeWidth={1.8} />
        </Tap>
        <T style={{ fontFamily: font.bold, fontSize: 20, letterSpacing: -0.3 }}>Find friends</T>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, height: 44, marginHorizontal: PAD, paddingHorizontal: 14, borderRadius: 12, backgroundColor: color.sunken }}>
        <Icon name="search" size={19} color={color.ink} strokeWidth={1.7} />
        <TextInput value={q} onChangeText={setQ} placeholder="Name or @handle" placeholderTextColor={color.inkSoft} autoCapitalize="none" style={{ flex: 1, height: 44, fontFamily: font.body, fontSize: 16, color: color.ink, outlineWidth: 0 }} />
      </View>
      <T v="small" style={{ paddingHorizontal: PAD, marginTop: space.md }}>
        Ratings and posts are only shared between friends.
      </T>
      <FlatList
        data={list}
        keyExtractor={(u) => u.id}
        contentContainerStyle={{ paddingBottom: space.xxxl, paddingTop: space.sm }}
        ItemSeparatorComponent={() => <View style={{ height: 1, marginLeft: PAD + 44 + space.md, backgroundColor: color.line }} />}
        renderItem={({ item: u }) => {
          const rel = relation(u.id);
          const action =
            rel === 'none' ? { label: 'Add friend', go: () => requestFriend(u.id), solid: true }
            : rel === 'incoming' ? { label: 'Accept', go: () => acceptRequest(u.id), solid: true }
            : rel === 'outgoing' ? { label: 'Requested', go: () => cancelRequest(u.id), solid: false }
            : { label: 'Friends', go: () => router.push(`/user/${u.id}`), solid: false };
          return (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: PAD, paddingVertical: 10 }}>
              <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, flex: 1 }}>
                <Avatar user={u} size={44} />
                <View style={{ flex: 1 }}>
                  <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16 }}>{u.name}</T>
                  <T numberOfLines={1} style={{ fontSize: 13, color: color.inkSoft }}>@{u.handle} · {u.school}</T>
                </View>
              </Tap>
              <Tap onPress={action.go} accessibilityLabel={rel === 'outgoing' ? `Cancel request to ${u.name}` : `${action.label}, ${u.name}`} style={{ height: 36, minWidth: 96, paddingHorizontal: 14, borderRadius: 10, alignItems: 'center', justifyContent: 'center', backgroundColor: action.solid ? color.maroon : color.paper, borderWidth: action.solid ? 0 : 1, borderColor: color.lineStrong }}>
                <T style={{ fontFamily: font.semibold, fontSize: 14, color: action.solid ? color.white : color.ink }}>{action.label}</T>
              </Tap>
            </View>
          );
        }}
      />
    </View>
  );
}
