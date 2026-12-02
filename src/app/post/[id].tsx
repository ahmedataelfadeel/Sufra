import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../../components/Icon';
import { Avatar, Photo, Score, T, Tap } from '../../components/ui';
import { rankOf, useStore } from '../../data/store';
import { useAppWidth } from '../../layout';
import { color, font, PAD, space } from '../../theme';

/** One review: the photo, the place, who rated it and how high, what they wrote and ordered, and the talk under it. */
export default function ReviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const appW = useAppWidth();
  const { ratings, user, restaurant, comment, me, toggleLike, toggleWant, wantToTry, isFriend } = useStore();
  const rating = ratings.find((r) => r.id === id);
  const [draft, setDraft] = useState('');
  const [composing, setComposing] = useState(false);
  const [menu, setMenu] = useState(false);
  const input = useRef<{ focus: () => void } | null>(null);

  // Posts are for friends only.
  if (!rating) return null;
  if (rating.userId !== me.id && !isFriend(rating.userId))
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, paddingTop: insets.top + space.xl, paddingHorizontal: PAD, gap: space.md }}>
        <T style={{ fontFamily: font.bold, fontSize: 20 }}>Only for friends</T>
        <T v="small">Reviews are shared between friends. Add {user(rating.userId).name.split(' ')[0]} as a friend to see this one.</T>
        <Tap onPress={() => router.replace(`/user/${rating.userId}`)} style={{ height: 44, justifyContent: 'center' }}>
          <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>See their profile</T>
        </Tap>
      </View>
    );
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  const isMe = u.id === me.id;
  const first = isMe ? 'Your' : `${u.name.split(' ')[0]}’s`;
  const rank = rankOf(ratings, u.id, place.id);
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const visited = new Date(rating.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const photoW = appW - PAD * 2;
  const n = (k: number, one: string) => `${k} ${k === 1 ? one : `${one}s`}`;

  const send = () => {
    if (!draft.trim()) return;
    comment(rating.id, draft.trim());
    setDraft('');
  };
  const startComment = () => {
    setComposing(true);
    setTimeout(() => input.current?.focus(), 50);
  };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: color.paper }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingTop: insets.top + space.xs, paddingHorizontal: PAD - 10, height: insets.top + 56 }}>
        <Tap onPress={() => router.back()} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="arrowLeft" size={24} strokeWidth={1.8} />
        </Tap>
        <T numberOfLines={1} style={{ flex: 1, fontFamily: font.bold, fontSize: 20, lineHeight: 26, letterSpacing: -0.3 }}>
          {isMe ? 'Your review' : `${first} review`}
        </T>
        <Tap onPress={() => setMenu((x) => !x)} accessibilityLabel="More options" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="more" size={22} />
        </Tap>
      </View>

      <ScrollView contentContainerStyle={{ paddingHorizontal: PAD, paddingTop: space.sm, paddingBottom: space.xl }}>
        {rating.photoUri ? <Photo uri={rating.photoUri} width={photoW} height={Math.round(photoW * 0.53)} alt={`${rating.dish ?? 'Food'} at ${place.name}`} rounded={12} /> : null}

        <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`} style={{ marginTop: rating.photoUri ? space.lg : space.xs }}>
          <T style={{ fontFamily: font.extrabold, fontSize: 30, lineHeight: 36, letterSpacing: -0.6, color: color.ink }}>{place.name}</T>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 6 }}>
            <Icon name="pin" size={15} color={color.inkSoft} />
            <T style={{ fontSize: 16, color: color.inkSoft }}>
              {place.cuisine} · {place.neighborhood}
            </T>
          </View>
        </Tap>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xl }}>
          <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name}>
            <Avatar user={u} size={48} />
          </Tap>
          <View style={{ flex: 1 }}>
            <T style={{ fontFamily: font.bold, fontSize: 17, lineHeight: 22 }}>{isMe ? 'You' : u.name.split(' ')[0]}</T>
            <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft }}>Visited {visited}</T>
          </View>
          <View style={{ alignItems: 'center' }} accessibilityLabel={`${first} rating ${rating.score.toFixed(1)}`}>
            <Score value={rating.score} size="lg" big />
            <T style={{ fontFamily: font.mono, fontSize: 11, lineHeight: 14, marginTop: 6, color: color.ink, letterSpacing: 0.4 }}>{`${first.toUpperCase()} RATING`}</T>
          </View>
        </View>

        {rank && (
          <View style={{ alignSelf: 'flex-start', marginTop: space.md, paddingHorizontal: 12, paddingVertical: 5, borderRadius: 4, backgroundColor: color.mustard }}>
            <T style={{ fontFamily: font.semibold, fontSize: 15, lineHeight: 20, color: color.ink }}>
              #{rank.rank} of {isMe ? 'your' : `${u.name.split(' ')[0]}’s`} {n(rank.total, 'spot')}
            </T>
          </View>
        )}

        {rating.review ? <T style={{ fontSize: 17, lineHeight: 25, marginTop: space.lg }}>{rating.review}</T> : null}

        {rating.dish ? (
          <>
            <Rule />
            <T style={{ fontFamily: font.bold, fontSize: 17, lineHeight: 22 }}>What {isMe ? 'you' : 'they'} ordered</T>
            <T style={{ fontSize: 16, lineHeight: 22, marginTop: 4 }}>{rating.dish}</T>
          </>
        ) : null}

        <Rule />
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Tap onPress={() => toggleLike(rating.id)} accessibilityLabel={liked ? `Unlike. ${n(rating.likes.length, 'like')}` : `Like. ${n(rating.likes.length, 'like')}`} style={{ height: 44, justifyContent: 'center', paddingRight: 4 }}>
            <T style={{ fontSize: 16, color: liked ? color.maroon : color.ink, fontFamily: liked ? font.semibold : font.body }}>{n(rating.likes.length, 'like')}</T>
          </Tap>
          <T style={{ fontSize: 16 }}> · {n(rating.comments.length, 'comment')}</T>
        </View>

        {rating.comments.map((c) => {
          const cu = user(c.userId);
          return (
            <View key={c.id} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.md }}>
              <Avatar user={cu} size={44} />
              <View style={{ flex: 1 }}>
                <T style={{ fontFamily: font.bold, fontSize: 16, lineHeight: 21 }}>{cu.id === me.id ? 'You' : cu.name.split(' ')[0]}</T>
                <T style={{ fontSize: 16, lineHeight: 22 }}>{c.body}</T>
              </View>
            </View>
          );
        })}
      </ScrollView>

      <View style={{ paddingHorizontal: PAD, paddingTop: space.md, paddingBottom: Math.max(insets.bottom, space.md), borderTopWidth: 1, borderTopColor: color.lineStrong, backgroundColor: color.paper }}>
        {composing ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <TextInput
              ref={input as never}
              value={draft}
              onChangeText={setDraft}
              placeholder="Add a comment"
              placeholderTextColor={color.inkSoft}
              onSubmitEditing={send}
              returnKeyType="send"
              style={{ flex: 1, height: 48, borderRadius: 12, backgroundColor: color.sunken, paddingHorizontal: 14, fontFamily: font.body, fontSize: 16, color: color.ink, outlineWidth: 0 }}
            />
            <Tap onPress={send} accessibilityLabel="Send comment" style={{ width: 44, height: 48, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" size={22} color={draft.trim() ? color.maroon : color.faint} />
            </Tap>
          </View>
        ) : (
          <View style={{ flexDirection: 'row', gap: 10 }}>
            <Tap haptic onPress={() => toggleWant(place.id)} accessibilityLabel={saved ? 'Saved to want to try' : 'Save to want to try'} style={{ flex: 1.6, height: 52, borderRadius: 12, backgroundColor: color.maroon, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={19} color={color.white} strokeWidth={1.8} />
              <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.white }}>{saved ? 'Saved to want to try' : 'Save to want to try'}</T>
            </Tap>
            <Tap onPress={startComment} accessibilityLabel="Comment" style={{ flex: 1, height: 52, borderRadius: 12, borderWidth: 1.5, borderColor: color.maroon, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
              <Icon name="comment" size={19} color={color.ink} strokeWidth={1.7} />
              <T style={{ fontFamily: font.medium, fontSize: 17, color: color.ink }}>Comment</T>
            </Tap>
          </View>
        )}
      </View>

      {menu && (
        <View style={{ position: 'absolute', top: insets.top + 52, right: PAD - 4, width: 230, paddingVertical: space.xs, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, zIndex: 10 }}>
          {[
            { label: `Open ${place.name}`, go: () => router.push(`/restaurant/${place.id}`) },
            { label: isMe ? 'Your profile' : `${u.name.split(' ')[0]}’s profile`, go: () => router.push(`/user/${u.id}`) },
          ].map((m) => (
            <Tap key={m.label} onPress={() => { setMenu(false); m.go(); }} style={{ height: 44, paddingHorizontal: space.lg, justifyContent: 'center' }}>
              <T numberOfLines={1} style={{ fontSize: 15 }}>{m.label}</T>
            </Tap>
          ))}
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

function Rule() {
  return <View style={{ height: 1, backgroundColor: color.lineStrong, marginVertical: space.lg }} />;
}
