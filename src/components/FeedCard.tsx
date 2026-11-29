import { Image } from 'expo-image';
import { router } from 'expo-router';
import { View } from 'react-native';

import { timeAgo, useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { duration } from '../motion';
import { color, font, radius, space } from '../theme';
import { HalalTags } from './Halal';
import { Icon } from './Icon';
import { PlateArt } from './PlateArt';
import { Avatar, Reveal, Score, T, Tap } from './ui';

export function FeedCard({ rating, showArt }: { rating: Rating; showArt?: boolean }) {
  const { user, restaurant, me, toggleLike, toggleWant, wantToTry } = useStore();
  const width = useAppWidth();
  const u = user(rating.userId);
  const place = restaurant(rating.restaurantId);
  const liked = rating.likes.includes(me.id);
  const saved = (wantToTry[me.id] ?? []).includes(place.id);
  const isMe = u.id === me.id;
  const mediaW = width - space.lg * 2 - 48;

  return (
    <View style={{ paddingHorizontal: space.lg, paddingTop: space.lg, paddingBottom: space.md, backgroundColor: color.paper }}>
      <View style={{ flexDirection: 'row', gap: space.md }}>
        <Tap onPress={() => router.push(`/user/${u.id}`)}>
          <Avatar user={u} size={36} />
        </Tap>

        <View style={{ flex: 1 }}>
          {/* headline row */}
          <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}>
            <View style={{ flex: 1 }}>
              <T v="body">
                <T v="bodyStrong" onPress={() => router.push(`/user/${u.id}`)}>
                  {isMe ? 'You' : u.name.split(' ')[0]}
                </T>
                <T v="body" style={{ color: color.inkSoft }}> rated </T>
                <T v="bodyStrong" onPress={() => router.push(`/restaurant/${place.id}`)}>
                  {place.name}
                </T>
              </T>
              <T v="caption" style={{ marginTop: 4 }}>
                {place.cuisine} · {place.neighborhood}
              </T>
            </View>
            <Tap onPress={() => router.push(`/restaurant/${place.id}`)}>
              <Score value={rating.score} size="md" />
            </Tap>
          </View>

          {rating.review ? (
            <T v="body" style={{ marginTop: space.sm, color: color.ink }}>
              {rating.review}
            </T>
          ) : null}

          {rating.dish ? (
            <T v="small" style={{ marginTop: space.xs }}>
              <T v="small" style={{ fontFamily: font.semibold, color: color.inkSoft }}>Ordered </T>
              {rating.dish}
            </T>
          ) : null}

          {rating.photoUri ? (
            <Image
              source={{ uri: rating.photoUri }}
              style={{ width: mediaW, height: mediaW * 0.75, borderRadius: radius.md, marginTop: space.md, backgroundColor: color.sunken }}
              contentFit="cover"
            />
          ) : showArt ? (
            <Tap onPress={() => router.push(`/restaurant/${place.id}`)}>
              <View style={{ borderRadius: radius.md, overflow: 'hidden', marginTop: space.md }}>
                <PlateArt place={place} width={mediaW} height={mediaW * 0.5} />
              </View>
            </Tap>
          ) : null}

          <View style={{ marginTop: space.md }}>
            <HalalTags halal={place.halal} max={3} />
          </View>

          {/* actions */}
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md, gap: space.xl }}>
            <Tap haptic onPress={() => toggleLike(rating.id)} accessibilityLabel="Like">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Reveal trigger={liked} fromScale={0.85} fade={false} ms={duration.select}>
                  <Icon name={liked ? 'heartFill' : 'heart'} size={20} color={liked ? color.maroon : color.inkSoft} />
                </Reveal>
                {rating.likes.length > 0 && <T v="caption" style={{ color: liked ? color.maroon : color.inkSoft }}>{rating.likes.length}</T>}
              </View>
            </Tap>
            <Tap onPress={() => router.push(`/post/${rating.id}`)} accessibilityLabel="Comments">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                <Icon name="comment" size={20} color={color.inkSoft} />
                {rating.comments.length > 0 && <T v="caption" style={{ color: color.inkSoft }}>{rating.comments.length}</T>}
              </View>
            </Tap>
            {!isMe && (
              <Tap haptic onPress={() => toggleWant(place.id)} accessibilityLabel="Want to try">
                <Reveal trigger={saved} fromScale={0.85} fade={false} ms={duration.select}>
                  <Icon name={saved ? 'bookmarkFill' : 'bookmark'} size={20} color={saved ? color.maroon : color.inkSoft} />
                </Reveal>
              </Tap>
            )}
            <View style={{ flex: 1 }} />
            <T v="caption" style={{ color: color.muted }}>{timeAgo(rating.createdAt)}</T>
          </View>
        </View>
      </View>
    </View>
  );
}
