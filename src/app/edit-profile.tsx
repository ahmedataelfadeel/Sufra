import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Avatar, Button, T, Tap } from '../components/ui';
import { useStore } from '../data/store';
import { color, font, space } from '../theme';

const PAD = 18;

export default function EditProfile() {
  const insets = useSafeAreaInsets();
  const { me, setProfile } = useStore();
  const [name, setName] = useState(me.name);
  const [city, setCity] = useState(me.city ?? '');
  const [bio, setBio] = useState(me.bio ?? '');
  const save = () => {
    setProfile({ name: name.trim() || me.name, city: city.trim() || undefined, bio: bio.trim() || undefined });
    router.back();
  };
  const field = { height: 48, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.sunken, paddingHorizontal: 14, fontFamily: font.body, fontSize: 16, color: color.ink, outlineWidth: 0 } as const;
  return (
    <ScrollView style={{ flex: 1, backgroundColor: color.paper }} contentContainerStyle={{ paddingTop: insets.top + space.xs, paddingBottom: space.xxxl }} keyboardShouldPersistTaps="handled">
      <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: PAD - 10 }}>
        <Tap onPress={() => router.back()} accessibilityLabel="Cancel" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="close" size={22} />
        </Tap>
        <T style={{ flex: 1, textAlign: 'center', fontFamily: font.bold, fontSize: 21, marginRight: 44 }}>Edit profile</T>
      </View>
      <View style={{ alignItems: 'center', marginTop: space.md }}>
        <Avatar user={me} size={96} />
      </View>
      <View style={{ paddingHorizontal: PAD, gap: space.md, marginTop: space.xl }}>
        <T style={{ fontFamily: font.semibold, fontSize: 14 }}>Name</T>
        <TextInput value={name} onChangeText={setName} style={field} accessibilityLabel="Name" />
        <T style={{ fontFamily: font.semibold, fontSize: 14 }}>City (optional)</T>
        <TextInput value={city} onChangeText={setCity} placeholder="Los Angeles" placeholderTextColor={color.inkSoft} style={field} accessibilityLabel="City" />
        <T style={{ fontFamily: font.semibold, fontSize: 14 }}>Bio</T>
        <TextInput value={bio} onChangeText={setBio} multiline maxLength={120} style={[field, { height: 88, paddingTop: 12, textAlignVertical: 'top' }]} accessibilityLabel="Bio" />
        <T style={{ fontSize: 13, color: color.inkSoft }}>@{me.handle} · Your handle can’t be changed in the demo.</T>
        <Button label="Save" onPress={save} style={{ marginTop: space.md }} />
      </View>
    </ScrollView>
  );
}
