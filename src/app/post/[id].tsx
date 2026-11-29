import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { FeedCard } from '../../components/FeedCard';
import { Icon } from '../../components/Icon';
import { Avatar, Divider, T, Tap } from '../../components/ui';
import { timeAgo, useStore } from '../../data/store';
import { color, font, radius, space } from '../../theme';

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { ratings, user, comment, me } = useStore();
  const rating = ratings.find((r) => r.id === id);
  const [draft, setDraft] = useState('');

  if (!rating) return null;

  const send = () => {
    if (!draft.trim()) return;
    comment(rating.id, draft.trim());
    setDraft('');
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.paper }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: insets.top + space.sm, paddingHorizontal: space.md, paddingBottom: space.sm }}>
        <Tap onPress={() => router.back()} accessibilityLabel="Back">
          <Icon name="chevronLeft" size={26} />
        </Tap>
        <T v="heading" style={{ flex: 1, textAlign: 'center', marginRight: 26 }}>
          Post
        </T>
      </View>
      <Divider />
      <ScrollView contentContainerStyle={{ paddingBottom: space.xl }}>
        <FeedCard rating={rating} showArt />
        <Divider />
        <T v="eyebrow" style={{ paddingHorizontal: space.lg, paddingTop: space.lg }}>
          {rating.comments.length ? `${rating.comments.length} ${rating.comments.length === 1 ? 'comment' : 'comments'}` : 'No comments yet'}
        </T>
        {rating.comments.map((c) => {
          const u = user(c.userId);
          return (
            <View key={c.id} style={{ flexDirection: 'row', gap: space.md, paddingHorizontal: space.lg, paddingTop: space.md }}>
              <Avatar user={u} size={30} />
              <View style={{ flex: 1 }}>
                <T v="small">
                  <T v="smallStrong">{u.id === me.id ? 'You' : u.name.split(' ')[0]}</T>
                  {'  '}
                  <T v="caption">{timeAgo(c.createdAt)}</T>
                </T>
                <T v="body" style={{ marginTop: 1 }}>
                  {c.body}
                </T>
              </View>
            </View>
          );
        })}
      </ScrollView>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.lg, paddingTop: space.sm, paddingBottom: Math.max(insets.bottom, space.sm), borderTopWidth: 1, borderTopColor: color.line }}>
        <Avatar user={me} size={30} />
        <TextInput
          value={draft}
          onChangeText={setDraft}
          placeholder="Add a comment"
          placeholderTextColor={color.faint}
          onSubmitEditing={send}
          returnKeyType="send"
          style={{ flex: 1, height: 40, borderRadius: radius.pill, backgroundColor: color.sunken, paddingHorizontal: space.md, fontFamily: font.body, fontSize: 15, color: color.ink, outlineWidth: 0 }}
        />
        <Tap onPress={send} accessibilityLabel="Send">
          <Icon name="send" size={22} color={draft.trim() ? color.maroon : color.faint} />
        </Tap>
      </View>
    </KeyboardAvoidingView>
  );
}
