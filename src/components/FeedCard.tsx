import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { rankOf, tasteMatch, timeAgo, useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { duration } from '../motion';
import { color, font, space } from '../theme';
import { Icon } from './Icon';
import { Avatar, Photo, Reveal, Score, T, Tap } from './ui';

const PAD = 20;

/**
 * One post: who ranked where, where it sits in their list and how close their taste is to
 * yours, then the review, the dish, and the photo (or an empty photo slot).
 */
export function FeedCard({ rating }: { rating: Rating; showArt?: boolean }) {
  const { ratings, user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const width = useAppWidth();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;
  const rank = rankOf(ratings, u.id, place.id);
  const match = isMe ? undefined : tasteMatch(ratings, me.id, u.id);
  const meta = [
    rank && `#${rank.rank} of ${isMe ? 'your' : 'their'} ${rank.total} ${rank.total === 1 ? 'spot' : 'spots'}`,
    match != null && `${match}% match`,
  ].filter(Boolean);
  // This post's photo first, then other people's photos of the same place.
  const photos = [rating.photoUri, ...ratings.filter((r) => r.restaurantId === place.id && r.id !== rating.id).map((r) => r.photoUri)].filter((x): x is string => !!x).slice(0, 4);
  const actionColor = color.inkSoft;
  void width;

  return (
    <View style={{ paddingHorizontal: PAD, paddingVertical: PAD, backgroundColor: color.paper }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Avatar user={u} size={40} />
        </Tap>
        <View style={{ flex: 1, paddingTop: 2 }}>
          <T style={{ fontSize: 15, lineHeight: 20 }}>
            <T style={{ fontFamily: font.bold, fontSize: 15 }} onPress={() => router.push(`/user/${u.id}`)}>
              {isMe ? 'You' : u.name.split(' ')[0]}
            </T>
            <T style={{ fontSize: 15, color: color.inkSoft }}> ranked </T>
            <T style={{ fontFamily: font.bold, fontSize: 15 }} onPress={() => router.push(`/restaurant/${place.id}`)}>
              {place.name}
            </T>
          </T>
          <T style={{ marginTop: 2, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>
            {place.cuisine} · {place.neighborhood}
          </T>
          {meta.length > 0 && <T style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>{meta.join(' · ')}</T>}
        </View>
        <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`}>
          <Score value={rating.score} />
        </Tap>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, marginHorizontal: -PAD, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
        {(photos.length ? photos : [undefined]).map((uri, i) => (
          <Tap key={uri ?? i} onPress={() => router.push(`/post/${rating.id}`)} accessibilityLabel={`Photo at ${place.name}`}>
            <Photo uri={uri} width={112} height={112} alt={`${rating.dish ?? 'Food'} at ${place.name}`} />
          </Tap>
        ))}
      </ScrollView>

      {rating.review ? (
        <T style={{ marginTop: space.md, fontSize: 15, lineHeight: 22 }}>
          <T style={{ fontFamily: font.bold, fontSize: 15 }}>Notes: </T>
          {rating.review}
        </T>
      ) : null}
      {rating.dish ? (
        <T style={{ marginTop: 4, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>Ordered {rating.dish}</T>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: -10, marginLeft: -10, paddingRight: 0 }}>
        <Tap haptic onPress={() => toggleLike(rating.id)} accessibilityLabel="Like" style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Reveal trigger={liked} fromScale={0.85} fade={false} ms={duration.select}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={20} color={liked ? color.ink : actionColor} />
          </Reveal>
          {rating.likes.length > 0 && <T style={{ fontFamily: font.medium, fontSize: 13, color: actionColor }}>{rating.likes.length}</T>}
        </Tap>
        <Tap onPress={() => router.push(`/post/${rating.id}`)} accessibilityLabel="Comments" style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Icon name="comment" size={20} color={actionColor} />
          {rating.comments.length > 0 && <T style={{ fontFamily: font.medium, fontSize: 13, color: actionColor }}>{rating.comments.length}</T>}
        </Tap>
        {!isMe && (
          <Tap haptic onPress={() => toggleWant(place.id)} accessibilityLabel="Want to try" style={{ minWidth: 44, height: 44, paddingHorizontal: 10, justifyContent: 'center' }}>
            <Reveal trigger={saved} fromScale={0.85} fade={false} ms={duration.select}>
              <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} color={saved ? color.ink : actionColor} />
            </Reveal>
          </Tap>
        )}
        <View style={{ flex: 1 }} />
        <T style={{ fontSize: 13, color: actionColor, marginBottom: 0 }}>{/^\d/.test(timeAgo(rating.createdAt)) ? `${timeAgo(rating.createdAt)} ago` : timeAgo(rating.createdAt)}</T>
      </View>
    </View>
  );
}
