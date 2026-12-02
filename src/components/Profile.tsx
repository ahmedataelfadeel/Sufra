import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useMyRecap } from '../data/useRecap';
import { photoSource } from '../data/ownPhotos';
import { useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { color, font, space, PAD } from '../theme';
import { FeedCard } from './FeedCard';
import { BackBar } from './Header';
import { type IconName } from './Icon';
import { Icon } from './Icon';
import { PendingReviews } from './PendingReviews';
import { Avatar, Button, T, Tap } from './ui';

type Tab = 'reviews' | 'photos';

/**
 * A profile. Your own: identity, stats, your month, and your rankings, reviews and photos.
 * Someone else's: the same, but only if you're friends; otherwise name, bio and a friend request.
 */
export function Profile({ userId, back }: { userId: string; back?: boolean }) {
  const insets = useSafeAreaInsets();
  const { user, ratings, restaurant, friendsOf, relation, requestFriend, cancelRequest, acceptRequest, declineRequest, removeFriend } = useStore();
  const u = user(userId) as ReturnType<typeof user> & { city?: string };
  const rel = relation(userId);
  const isMe = rel === 'me';
  const canSee = isMe || rel === 'friend';
  const first = u.name.split(' ')[0];

  const theirs = useMemo(() => (canSee ? ratings.filter((r) => r.userId === userId) : []), [ratings, userId, canSee]);
  // Same order as "#N of your spots" everywhere else: your score, then most recent first.
  const spots = new Set(theirs.map((r) => r.restaurantId)).size;

  const [tab, setTab] = useState<Tab>('photos');
  const [viewing, setViewing] = useState<Rating | null>(null);
  const photos = theirs.filter((r) => r.photoUri).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { wantToTry } = useStore();
  const recap = useMyRecap();

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.xs, paddingBottom: space.xxxl }}>
        {isMe || !back ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52 }}>
            <T numberOfLines={1} style={{ flex: 1, fontFamily: font.bold, fontSize: 20 }}>@{u.handle}</T>
            {isMe && (
              <Tap onPress={() => router.push('/settings')} accessibilityLabel="Settings" style={{ width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}>
                <Icon name="gear" size={22} strokeWidth={1.6} />
              </Tap>
            )}
          </View>
        ) : (
          <BackBar />
        )}

        {/* Photo, name, counts */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 20, paddingHorizontal: PAD, marginTop: space.sm }}>
          <Avatar user={u} size={80} />
          <View style={{ flex: 1 }}>
            <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 19 }}>{u.name}</T>
            <View style={{ flexDirection: 'row', gap: 24, marginTop: 6 }}>
              <T style={{ fontSize: 15, color: color.inkSoft }}><T style={{ fontFamily: font.bold, fontSize: 15 }}>{canSee ? spots : '–'}</T> spots</T>
              <T style={{ fontSize: 15, color: color.inkSoft }}><T style={{ fontFamily: font.bold, fontSize: 15 }}>{friendsOf(userId).length}</T> friends</T>
            </View>
          </View>
        </View>
        {u.bio ? <T style={{ paddingHorizontal: PAD, marginTop: space.md, fontSize: 15, lineHeight: 21 }}>{u.bio}</T> : null}

        {!canSee ? (
          <View style={{ paddingHorizontal: PAD, marginTop: space.lg, gap: space.md }}>
            <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>
              {rel === 'outgoing' ? `Once ${first} accepts, you’ll see their ratings and posts.` : `Ratings and posts are only shared between friends. Add ${first} to see theirs.`}
            </T>
            {rel === 'none' && <Button label="Add friend" onPress={() => requestFriend(userId)} />}
            {rel === 'outgoing' && <Button label="Requested · Cancel" kind="secondary" onPress={() => cancelRequest(userId)} />}
            {rel === 'incoming' && (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Button label="Accept" onPress={() => acceptRequest(userId)} style={{ flex: 1 }} />
                <Button label="Decline" kind="secondary" onPress={() => declineRequest(userId)} />
              </View>
            )}
          </View>
        ) : (
          <>
            <View style={{ paddingHorizontal: PAD, marginTop: space.md }}>
              {isMe ? <Button label="Edit profile" kind="secondary" onPress={() => router.push('/edit-profile')} /> : <Button label="Friends · Remove" kind="secondary" onPress={() => removeFriend(userId)} />}
            </View>

            {isMe && (
              <View style={{ marginTop: space.lg, borderTopWidth: 1, borderTopColor: color.line }}>
                <Row icon="check" label="Been" value={spots} onPress={() => router.push('/lists')} />
                <Row icon="bookmark" label="Want to try" value={(wantToTry[userId] ?? []).length} onPress={() => router.push('/list/want')} />
                <Row icon="trophy" label="Leaderboard" onPress={() => router.push('/leaderboard')} />
                {recap && <Row icon="star" label={`${recap.monthName} recap`} onPress={() => router.push('/recap')} />}
              </View>
            )}

            {isMe && <PendingReviews style={{ marginHorizontal: PAD, marginTop: space.lg }} />}

            {/* Tabs */}
            <View style={{ flexDirection: 'row', marginHorizontal: PAD, marginTop: space.lg, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
              {([['photos', 'Photos'], ['reviews', 'Reviews']] as const).map(([k, label]) => {
                const on = tab === k;
                return (
                  <Tap key={k} onPress={() => setTab(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: 1, height: 46, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2, borderBottomColor: on ? color.ink : 'transparent', marginBottom: -1 }}>
                    <T style={{ fontFamily: on ? font.semibold : font.body, fontSize: 15, color: on ? color.ink : color.inkSoft }}>{label}</T>
                  </Tap>
                );
              })}
            </View>

            {tab === 'reviews' &&
              (theirs.filter((r) => r.review).length === 0 ? (
                <View style={{ paddingHorizontal: PAD }}>
                  <Empty text={isMe ? 'Reviews you write show up here.' : `${first} hasn’t written a review yet.`} />
                </View>
              ) : (
                [...theirs]
                  .filter((r) => r.review)
                  .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                  .map((r, i) => (
                    <View key={r.id} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: color.lineStrong, marginHorizontal: i ? PAD : 0 }}>
                      <FeedCard rating={r} />
                      {isMe && (
                        <Tap onPress={() => router.push({ pathname: '/rate', params: { id: r.restaurantId } })} accessibilityLabel={`Edit your review of ${restaurant(r.restaurantId).name}`} style={{ alignSelf: 'flex-start', height: 40, justifyContent: 'center', marginLeft: PAD, marginTop: -6, marginBottom: 6 }}>
                          <T style={{ fontFamily: font.semibold, fontSize: 14, color: color.maroon }}>Edit review</T>
                        </Tap>
                      )}
                    </View>
                  ))
              ))}

            {tab === 'photos' &&
              (photos.length === 0 ? (
                <View style={{ paddingHorizontal: PAD }}>
                  <Empty text={isMe ? 'Photos you add to reviews show up here.' : `${first} hasn’t shared photos yet.`} />
                </View>
              ) : (
                <PhotoGrid items={photos} onOpen={setViewing} />
              ))}
          </>
        )}
      </ScrollView>

      <PhotoViewer rating={viewing} onClose={() => setViewing(null)} />
    </View>
  );
}

function PlaceThumbPhoto({ uri }: { uri: string }) {
  return <Image source={photoSource(uri)} style={{ width: 84, height: 84, borderRadius: 10, backgroundColor: color.photo }} contentFit="cover" accessible={false} />;
}

function PhotoGrid({ items, onOpen }: { items: Rating[]; onOpen: (r: Rating) => void }) {
  const { restaurant } = useStore();
  const w = useAppWidth();
  const gap = 3;
  const cell = Math.floor((w - PAD * 2 - gap * 2) / 3);
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap, paddingHorizontal: PAD, marginTop: space.md }}>
      {items.map((r) => (
        <Tap key={r.id} onPress={() => onOpen(r)} accessibilityLabel={`Photo from ${restaurant(r.restaurantId).name}. Open`}>
          <Image source={photoSource(r.photoUri!)} style={{ width: cell, height: cell, borderRadius: 6, backgroundColor: color.photo }} contentFit="cover" />
        </Tap>
      ))}
    </View>
  );
}

/** Full photo, uncropped, with where it was taken and a link to the review. */
function PhotoViewer({ rating, onClose }: { rating: Rating | null; onClose: () => void }) {
  const { restaurant } = useStore();
  const insets = useSafeAreaInsets();
  if (!rating?.photoUri) return null;
  const p = restaurant(rating.restaurantId);
  return (
    <Modal visible animationType="fade" onRequestClose={onClose} transparent>
      <View style={{ flex: 1, backgroundColor: 'rgba(16,16,14,0.96)', paddingTop: insets.top, paddingBottom: insets.bottom + space.lg }}>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingHorizontal: 8 }}>
          <Tap onPress={onClose} accessibilityLabel="Close photo" style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={24} color={color.white} />
          </Tap>
        </View>
        <Image source={photoSource(rating.photoUri)} style={{ flex: 1 }} contentFit="contain" accessibilityLabel={`${rating.dish ?? 'Food'} at ${p.name}`} />
        <View style={{ paddingHorizontal: PAD, paddingTop: space.lg }}>
          <T style={{ fontFamily: font.bold, fontSize: 18, color: color.white }}>{p.name}</T>
          <T style={{ fontSize: 14, color: 'rgba(255,255,255,0.75)', marginTop: 2 }}>
            {[rating.dish, new Date(rating.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })].filter(Boolean).join(' · ')}
          </T>
          <Tap onPress={() => { onClose(); router.push(`/post/${rating.id}`); }} accessibilityLabel="Open the review" style={{ height: 44, justifyContent: 'center' }}>
            <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.mustard }}>Open the review →</T>
          </Tap>
        </View>
      </View>
    </Modal>
  );
}

function Empty({ text }: { text: string }): ReactNode {
  return <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, paddingVertical: space.xl }}>{text}</T>;
}

function Row({ icon, label, value, onPress }: { icon: IconName; label: string; value?: number; onPress: () => void }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={value != null ? `${label}, ${value}` : label} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, height: 56, paddingHorizontal: PAD, borderBottomWidth: 1, borderBottomColor: color.line }}>
      <Icon name={icon} size={20} strokeWidth={1.7} />
      <T style={{ flex: 1, fontFamily: font.semibold, fontSize: 16 }}>{label}</T>
      {value != null && <T style={{ fontFamily: font.semibold, fontSize: 16 }}>{value}</T>}
      <Icon name="chevronRight" size={18} color={color.inkSoft} strokeWidth={1.7} />
    </Tap>
  );
}
