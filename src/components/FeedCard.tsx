import { router } from 'expo-router';
import { View } from 'react-native';

import { rankOf, tasteMatch, timeAgo, useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { duration } from '../motion';
import { color, font, space } from '../theme';
import { HalalTags } from './Halal';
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
  const ago = timeAgo(rating.createdAt);
  const meta = [
    rank && `#${rank.rank} of ${isMe ? 'your' : 'their'} ${rank.total} ${rank.total === 1 ? 'spot' : 'spots'}`,
    match != null && `${match}% taste match`,
    /^\d/.test(ago) ? `${ago} ago` : ago,
  ].filter(Boolean);
  const mediaW = width - PAD * 2;
  const actionColor = color.inkSoft;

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
          <T style={{ marginTop: 4, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>{meta.join(' · ')}</T>
        </View>
        <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`}>
          <Score value={rating.score} solid />
        </Tap>
      </View>

      {rating.review ? <T style={{ marginTop: space.md, fontSize: 15, lineHeight: 22 }}>{rating.review}</T> : null}

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.md }}>
        {rating.dish ? (
          <View style={{ height: 28, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 999, backgroundColor: color.sunken }}>
            <T style={{ fontFamily: font.medium, fontSize: 13 }}>{rating.dish[0].toUpperCase() + rating.dish.slice(1)}</T>
          </View>
        ) : null}
        <HalalTags halal={place.halal} max={2} />
      </View>

      <Tap onPress={() => router.push(`/restaurant/${place.id}`)} accessibilityLabel={`Open ${place.name}`} style={{ marginTop: space.md }}>
        <Photo uri={rating.photoUri} width={mediaW} height={Math.round(mediaW * (2 / 3))} alt={`${rating.dish ?? 'Food'} at ${place.name}`} />
      </Tap>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4, marginBottom: -10, marginLeft: -10 }}>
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
      </View>
    </View>
  );
}
