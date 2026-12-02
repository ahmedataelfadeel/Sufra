import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Pressable, useWindowDimensions, View } from 'react-native';

import { rankOf, timeAgo, useStore } from '../data/store';
import type { Rating } from '../data/types';
import { duration } from '../motion';
import { APP_MAX_WIDTH } from '../layout';
import { color, font, PAD, space } from '../theme';
import { Icon } from './Icon';
import { Avatar, Photo, Reveal, Score, T, Tap } from './ui';

/**
 * One post: who ranked where, where it sits in their list, one wide photo, their words, and
 * like / comment / save. The post opens the review; the restaurant name opens the restaurant.
 * No photo: the post is text-led, with no empty frame.
 */
export function FeedCard({ rating }: { rating: Rating; showArt?: boolean }) {
  const { ratings, user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const { width } = useWindowDimensions();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;
  const rank = rankOf(ratings, u.id, place.id);
  const openPost = () => router.push(`/post/${rating.id}`);
  const openPlace = () => router.push(`/restaurant/${place.id}`);
  const ago = timeAgo(rating.createdAt);
  const name = isMe ? 'You' : u.name.split(' ')[0];

  return (
    <View style={{ paddingHorizontal: PAD, paddingTop: space.lg, paddingBottom: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
        <Tap onPress={() => router.push(`/user/${u.id}`)} accessibilityLabel={u.name} hitSlop={4}>
          <Avatar user={u} size={44} />
        </Tap>
        <View style={{ flex: 1 }}>
          <T style={{ fontFamily: font.bold, fontSize: 16, lineHeight: 21 }}>
            {name}
            <T style={{ fontFamily: font.body, fontSize: 16 }}> ranked </T>
            <T style={{ fontFamily: font.bold, fontSize: 16 }} onPress={openPlace}>
              {place.name}
            </T>
          </T>
          <T style={{ fontSize: 13, lineHeight: 18, color: color.inkSoft }}>{/^\d/.test(ago) ? `${ago} ago` : ago}</T>
          <Meta icon="pin" text={`${place.cuisine} · ${place.neighborhood}`} />
          {rank && <Meta icon="hash" text={`#${rank.rank} of ${isMe ? 'your' : 'their'} ${rank.total} ${rank.total === 1 ? 'spot' : 'spots'}`} />}
        </View>
        <Tap onPress={openPost} accessibilityLabel={`${name}'s rating ${rating.score.toFixed(1)}`}>
          <Score value={rating.score} size="md" big />
        </Tap>
      </View>

      {rating.photoUri ? (
        <DoubleTapPhoto uri={rating.photoUri} size={Math.min(width, APP_MAX_WIDTH)} alt={`${rating.dish ?? 'Food'} at ${place.name}`} onDouble={() => !liked && toggleLike(rating.id)} />
      ) : null}

      <Tap onPress={openPost} accessibilityLabel={`Open ${name}'s review of ${place.name}`} style={{ marginTop: space.md, paddingHorizontal: rating.photoUri ? 2 : 0 }}>
        {rating.review ? <T style={{ fontSize: 16, lineHeight: 22 }}>{rating.review}</T> : null}
        {rating.dish ? <T style={{ fontSize: 14, lineHeight: 20, marginTop: 4, color: color.inkSoft }}>Ordered: {rating.dish}</T> : null}
      </Tap>

      <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2, marginLeft: -10 }}>
        <Tap haptic onPress={() => toggleLike(rating.id)} accessibilityLabel={liked ? `Unlike, ${rating.likes.length} likes` : `Like, ${rating.likes.length} likes`} style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Reveal trigger={liked} fromScale={0.85} fade={false} ms={duration.select}>
            <Icon name={liked ? 'heartFill' : 'heart'} size={20} color={liked ? color.maroon : color.ink} strokeWidth={1.6} />
          </Reveal>
          <T style={{ fontSize: 14, color: color.ink }}>{rating.likes.length}</T>
        </Tap>
        <Tap onPress={openPost} accessibilityLabel={`Comments, ${rating.comments.length}`} style={{ minWidth: 44, height: 44, paddingHorizontal: 10, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Icon name="comment" size={20} color={color.ink} strokeWidth={1.6} />
          <T style={{ fontSize: 14, color: color.ink }}>{rating.comments.length}</T>
        </Tap>
        <View style={{ flex: 1 }} />
        {!isMe && (
          <Tap haptic onPress={() => toggleWant(place.id)} accessibilityLabel={saved ? `Saved ${place.name} to want to try` : `Save ${place.name} to want to try`} style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={21} color={saved ? color.maroon : color.ink} strokeWidth={1.6} />
          </Tap>
        )}
      </View>
    </View>
  );
}

function Meta({ icon, text }: { icon: 'pin' | 'hash'; text: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 3 }}>
      <Icon name={icon} size={13} color={color.inkSoft} strokeWidth={1.75} />
      <T numberOfLines={1} style={{ flex: 1, fontSize: 13, lineHeight: 18, color: color.inkSoft }}>
        {text}
      </T>
    </View>
  );
}

/** Full-width square photo. Double-tap to like, with a heart that pops and fades. */
function DoubleTapPhoto({ uri, size, alt, onDouble }: { uri: string; size: number; alt: string; onDouble: () => void }) {
  const last = useRef(0);
  const [burst, setBurst] = useState(0);
  return (
    <Pressable
      accessibilityLabel={`${alt}. Double-tap to like`}
      onPress={() => {
        const now = Date.now();
        if (now - last.current < 300) {
          onDouble();
          setBurst((b) => b + 1);
          last.current = 0;
        } else last.current = now;
      }}
      style={{ marginTop: space.md, marginHorizontal: -PAD }}
    >
      <Photo uri={uri} width={size} height={size} alt={alt} rounded={0} />
      {burst > 0 && <Burst key={burst} />}
    </Pressable>
  );
}

function Burst() {
  const [on, setOn] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setOn(false), 700);
    return () => clearTimeout(t);
  }, []);
  if (!on) return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, alignItems: 'center', justifyContent: 'center' }}>
      <Reveal trigger={1} fromScale={0.4} ms={duration.select}>
        <Icon name="heartFill" size={96} color={color.white} strokeWidth={0} />
      </Reveal>
    </View>
  );
}
