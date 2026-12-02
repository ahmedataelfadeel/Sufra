import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Avatar, T, Tap } from '../components/ui';
import { useStore } from '../data/store';
import { color, font, space } from '../theme';

const PAD = 18;

/** Make a list: name, optional note, privacy (Private by default), then add spots. */
export default function NewList() {
  const insets = useSafeAreaInsets();
  const { me, friendsOf, user, createList } = useStore();
  const friends = friendsOf(me.id).map(user);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [privacy, setPrivacy] = useState<'private' | 'shared'>('private');
  const [picked, setPicked] = useState<string[]>([]);
  const ok = name.trim().length > 0 && (privacy === 'private' || picked.length > 0);

  const save = () => {
    if (!ok) return;
    const id = createList({ name: name.trim(), description: description.trim() || undefined, privacy, collaborators: privacy === 'shared' ? picked : [] });
    router.replace(`/list/${id}`);
  };

  const field = { height: 50, borderRadius: 12, borderWidth: 1, borderColor: color.lineStrong, paddingHorizontal: 14, fontFamily: font.body, fontSize: 17, color: color.ink, backgroundColor: color.paper, outlineWidth: 0 } as object;
  const label = { fontFamily: font.semibold, fontSize: 15, marginBottom: 6, marginTop: space.lg } as const;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: Math.max(insets.top, 12) }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD - 6, height: 52 }}>
        <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace('/lists'))} accessibilityLabel="Cancel" style={{ height: 44, justifyContent: 'center', paddingHorizontal: 6 }}>
          <T style={{ fontSize: 17 }}>Cancel</T>
        </Tap>
        <T style={{ fontFamily: font.bold, fontSize: 18 }}>New list</T>
        <Tap onPress={save} accessibilityLabel={ok ? 'Create list' : 'Create list, disabled'} style={{ height: 44, justifyContent: 'center', paddingHorizontal: 6, opacity: ok ? 1 : 0.4 }}>
          <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>Create</T>
        </Tap>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingHorizontal: PAD, paddingBottom: insets.bottom + space.xxxl }}>
        <T style={label}>Name</T>
        <TextInput value={name} onChangeText={setName} autoFocus placeholder="Late-night Westwood" placeholderTextColor={color.inkSoft} maxLength={60} style={field} accessibilityLabel="List name" />
        <T style={label}>Description <T style={{ fontFamily: font.body, color: color.inkSoft }}>(optional)</T></T>
        <TextInput value={description} onChangeText={setDescription} placeholder="A neighborhood, a craving, or your people." placeholderTextColor={color.inkSoft} maxLength={140} multiline style={[field, { height: 84, paddingTop: 12, textAlignVertical: 'top' }]} accessibilityLabel="Description" />

        <T style={label}>Who can see it</T>
        {([
          ['private', 'lock', 'Private', 'Only you can see this list.'],
          ['shared', 'people', 'Shared with friends', 'Only the friends you pick can see and add to it.'],
        ] as const).map(([k, icon, title, body]) => {
          const on = privacy === k;
          return (
            <Tap key={k} onPress={() => setPrivacy(k)} accessibilityLabel={`${title}${on ? ', selected' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, marginBottom: 8, borderRadius: 12, borderWidth: on ? 1.5 : 1, borderColor: on ? color.maroon : color.lineStrong, backgroundColor: on ? color.mustardTint : color.paper }}>
              <Icon name={icon} size={20} color={on ? color.maroon : color.ink} strokeWidth={1.7} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: font.semibold, fontSize: 16 }}>{title}</T>
                <T style={{ fontSize: 14, lineHeight: 19, color: color.inkSoft }}>{body}</T>
              </View>
              <View style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: on ? color.maroon : color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
                {on && <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: color.maroon }} />}
              </View>
            </Tap>
          );
        })}

        {privacy === 'shared' && (
          <View style={{ marginTop: space.sm }}>
            <T style={label}>Share with</T>
            {friends.length === 0 ? (
              <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>You can only share with friends, and you haven’t added any yet.</T>
            ) : (
              friends.map((f) => {
                const on = picked.includes(f.id);
                return (
                  <Tap key={f.id} onPress={() => setPicked((p) => (on ? p.filter((x) => x !== f.id) : [...p, f.id]))} accessibilityLabel={`${f.name}${on ? ', selected' : ''}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 8 }}>
                    <Avatar user={f} size={36} />
                    <T style={{ flex: 1, fontSize: 16 }}>{f.name}</T>
                    <View style={{ width: 24, height: 24, borderRadius: 6, borderWidth: on ? 0 : 1.5, borderColor: color.lineStrong, backgroundColor: on ? color.maroon : color.paper, alignItems: 'center', justifyContent: 'center' }}>
                      {on && <Icon name="check" size={15} color={color.white} strokeWidth={2.2} />}
                    </View>
                  </Tap>
                );
              })
            )}
          </View>
        )}

        <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft, marginTop: space.lg }}>You’ll add spots next.</T>
      </ScrollView>
    </View>
  );
}
