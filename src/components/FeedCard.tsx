import { router } from 'expo-router';
import { ScrollView, View } from 'react-native';

import { fmtMiles, milesFrom, rankOf, timeAgo, useStore } from '../data/store';
import type { Rating } from '../data/types';
import { duration } from '../motion';
import { color, font, PAD, radius, space } from '../theme';
import { Icon } from './Icon';
import { Avatar, Photo, Reveal, Score, T, Tap } from './ui';

const SQUARE = 122;

/**
 * One post ("D — Everyday"): who ranked where and with whom, where it sits in their list,
 * a sideways row of photos, their notes, and likes / comments / want to try.
 * The restaurant name, the photos and the notes open the restaurant page.
 */
export function FeedCard({ rating }: { rating: Rating; showArt?: boolean }) {
  const { ratings, user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;
  const rank = rankOf(ratings, u.id, place.id);
  const withNames = (rating.withIds ?? []).map((id) => (id === me.id ? 'you' : user(id)?.name.split(' ')[0])).filter(Boolean);
  const openPlace = () => router.push(`/restaurant/${place.id}`);
  // This post's photo first, then other people's photos of the same place.
  const photos = [rating.photoUri, ...ratings.filter((r) => r.restaurantId === place.id && r.id !== rating.id).map((r) => r.photoUri)]
    .filter((x): x is string => !!x)
    .slice(0, 4);
  const ago = timeAgo(rating.createdAt);

  const line2 = [rank && `#${rank.rank} of ${isMe ? 'your' : 'their'} ${rank.total} ${rank.total === 1 ? 'spot' : 'spots'}`, rating.visits && `${rating.visits} ${rating.visits === 1 ? 'visit' : 'visits'}`].filter(Boolean);

  return (
    <View style={{ paddingHorizontal: PAD, paddingVertical: PAD }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} hitSlop={4}>
          <Avatar user={u} size={40} />
        </Tap>
        <View style={{ flex: 1 }}>
          <T style={{ fontSize: 15, lineHeight: 20 }}>
            <T style={{ fontFamily: font.bold, fontSize: 15 }} onPress={() => router.push(`/user/${u.id}`)}>
              {isMe ? 'You' : u.name.split(' ')[0]}
            </T>
            <T style={{ fontSize: 15, color: color.inkSoft }}> ranked </T>
            <T style={{ fontFamily: font.bold, fontSize: 15 }} onPress={openPlace}>
              {place.name}
            </T>
            {withNames.length > 0 && (
              <>
                <T style={{ fontSize: 15, color: color.inkSoft }}> with </T>
                <T style={{ fontFamily: font.bold, fontSize: 15 }}>{withNames.join(', ')}</T>
              </>
            )}
          </T>
          <Meta icon="pin" text={`${place.cuisine} · ${place.neighborhood} · ${fmtMiles(milesFrom(place))}`} />
          {line2.length > 0 && <Meta icon="hash" text={line2.join(' · ')} />}
        </View>
        <Tap onPress={openPlace} accessibilityLabel={`${place.name}, score ${rating.score.toFixed(1)}`}>
          <Score value={rating.score} />
        </Tap>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: space.md, marginHorizontal: -PAD, flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: PAD, gap: space.sm }}>
        {(photos.length ? photos : [undefined]).map((uri, i) => (
          <Tap key={uri ?? i} onPress={openPlace} accessibilityLabel={`Photos of ${place.name}`}>
            <Photo uri={uri} width={SQUARE} height={SQUARE} alt={`${rating.dish ?? 'Food'} at ${place.name}`} />
          </Tap>
        ))}
      </ScrollView>

      {rating.review || rating.dish ? (
        <Tap onPress={openPlace} style={{ marginTop: space.md }}>
          <T style={{ fontSize: 15, lineHeight: 21 }}>
            <T style={{ fontFamily: font.bold, fontSize: 15 }}>Notes: </T>
            {rating.review ?? ''}
            {rating.dish ? <T style={{ fontSize: 15, color: color.inkSoft }}>{rating.review ? ' · ' : ''}Ordered {rating.dish}</T> : null}
          </T>
        </Tap>
      ) : null}

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.sm, marginLeft: -10 }}>
        <Tap haptic onPress={() => toggleLike(rating.id)} accessibilityLabel={liked ? 'Unlike' : 'Like'} style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Reveal trigger={liked} fromScale={0.85} fade={false} ms={duration.select}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={19} color={liked ? color.ink : color.inkSoft} />
          </Reveal>
          <T style={{ fontFamily: font.medium, fontSize: 13, color: color.inkSoft }}>{rating.likes.length}</T>
        </Tap>
        <Tap onPress={() => router.push(`/post/${rating.id}`)} accessibilityLabel="Comments" style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 5 }}>
          <Icon name="comment" size={19} color={color.inkSoft} />
          <T style={{ fontFamily: font.medium, fontSize: 13, color: color.inkSoft }}>{rating.comments.length}</T>
        </Tap>
        <T style={{ fontSize: 13, color: color.inkSoft }}>{/^\d/.test(ago) ? `${ago} ago` : ago}</T>
        <View style={{ flex: 1 }} />
        {!isMe && (
          <Tap
            haptic
            onPress={() => toggleWant(place.id)}
            accessibilityLabel={saved ? 'Saved to want to try' : 'Want to try'}
            style={{ flexDirection: 'row', alignItems: 'center', gap: 5, height: 34, paddingHorizontal: 12, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong }}
          >
            <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={15} color={color.ink} />
            <T style={{ fontFamily: font.semibold, fontSize: 13 }}>{saved ? 'Saved' : 'Want to try'}</T>
          </Tap>
        )}
      </View>
    </View>
  );
}

function Meta({ icon, text }: { icon: 'pin' | 'hash'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 3 }}>
      <Icon name={icon} size={13} color={color.inkSoft} strokeWidth={1.75} />
      <T numberOfLines={1} style={{ flex: 1, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>
        {text}
      </T>
    </View>
  );
}
