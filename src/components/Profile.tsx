import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Modal, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { photoSource } from '../data/ownPhotos';
import { useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { color, font, space } from '../theme';
import { FeedCard } from './FeedCard';
import { Icon } from './Icon';
import { PlaceThumb } from './PlaceSheet';
import { PendingReviews } from './PendingReviews';
import { RecapEntry } from './RecapEntry';
import { Avatar, Button, Score, T, Tap } from './ui';

const PAD = 18;
type Tab = 'ranked' | 'reviews' | 'photos';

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
  const ranked = useMemo(() => [...theirs].sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt)), [theirs]);
  const spots = new Set(theirs.map((r) => r.restaurantId)).size;
  const cuisines = new Set(theirs.map((r) => restaurant(r.restaurantId).cuisine)).size;
  const reviews = theirs.filter((r) => r.review).length;

  const [tab, setTab] = useState<Tab>('ranked');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<Rating | null>(null);
  const cuisineList = [...new Set(ranked.map((r) => restaurant(r.restaurantId).cuisine))].sort();
  const rankedShown = ranked.filter((r) => !cuisine || restaurant(r.restaurantId).cuisine === cuisine);
  const photos = theirs.filter((r) => r.photoUri).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.xs, paddingBottom: space.xxxl }}>
        {/* Header */}
        <View style={{ flexDirection: 'row', alignItems: 'center', height: 52, paddingHorizontal: PAD - 10 }}>
          <View style={{ width: 44 }}>
            {back && (
              <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} accessibilityLabel="Back" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="arrowLeft" size={24} strokeWidth={1.8} />
              </Tap>
            )}
          </View>
          <T style={{ flex: 1, textAlign: 'center', fontFamily: font.bold, fontSize: 21, letterSpacing: -0.3 }}>{isMe ? 'Your profile' : first}</T>
          <View style={{ width: 44 }}>
            {isMe && (
              <Tap onPress={() => router.push('/settings')} accessibilityLabel="Settings" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="gear" size={24} strokeWidth={1.6} />
              </Tap>
            )}
          </View>
        </View>

        {/* Identity */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: PAD, marginTop: space.sm }}>
          <Avatar user={u} size={96} />
          <View style={{ flex: 1 }}>
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.sm }}>
              <T numberOfLines={2} style={{ flex: 1, fontFamily: font.extrabold, fontSize: 30, lineHeight: 34, letterSpacing: -0.6 }}>{u.name}</T>
              {isMe && (
                <Tap onPress={() => router.push('/edit-profile')} accessibilityLabel="Edit profile" style={{ height: 36, paddingHorizontal: 16, borderRadius: 8, borderWidth: 1.5, borderColor: color.maroon, justifyContent: 'center', marginTop: 2 }}>
                  <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Edit</T>
                </Tap>
              )}
            </View>
            <T numberOfLines={1} style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>
              @{u.handle}
              {u.city ? ` · ${u.city}` : u.school ? ` · ${u.school}` : ''}
            </T>
            {u.bio ? <T style={{ fontSize: 16, lineHeight: 22, marginTop: 6 }}>{u.bio}</T> : null}
          </View>
        </View>

        {/* Not friends: nothing else is shared */}
        {!canSee ? (
          <View style={{ paddingHorizontal: PAD, marginTop: space.xl, gap: space.md }}>
            <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>
              {rel === 'outgoing' ? `Once ${first} accepts, you’ll see their ratings and posts.` : `Ratings and posts are only shared between friends. Add ${first} to see theirs.`}
            </T>
            {rel === 'none' && <Button label="Add friend" onPress={() => requestFriend(userId)} />}
            {rel === 'outgoing' && <Button label="Requested · Cancel" kind="secondary" onPress={() => cancelRequest(userId)} />}
            {rel === 'incoming' && (
              <View style={{ flexDirection: 'row', gap: space.sm }}>
                <Button label="Accept friend request" onPress={() => acceptRequest(userId)} style={{ flex: 1 }} />
                <Button label="Decline" kind="secondary" onPress={() => declineRequest(userId)} />
              </View>
            )}
            <T style={{ fontSize: 13, color: color.inkSoft }}>{friendsOf(userId).length} friends</T>
          </View>
        ) : (
          <>
            {/* Stats */}
            <View style={{ flexDirection: 'row', marginTop: space.xl, marginHorizontal: PAD }}>
              {[
                { n: spots, l: spots === 1 ? 'Spot' : 'Spots' },
                { n: cuisines, l: cuisines === 1 ? 'Cuisine' : 'Cuisines' },
                { n: reviews, l: reviews === 1 ? 'Review' : 'Reviews' },
              ].map((s, i) => (
                <View key={s.l} style={{ flex: 1, alignItems: 'center', borderLeftWidth: i ? 1 : 0, borderLeftColor: color.lineStrong }}>
                  <T style={{ fontFamily: font.bold, fontSize: 26, lineHeight: 30 }}>{s.n}</T>
                  <T style={{ fontSize: 16, lineHeight: 21 }}>{s.l}</T>
                </View>
              ))}
            </View>

            {isMe && <PendingReviews style={{ marginHorizontal: PAD, marginTop: space.xl }} />}
            {isMe && <RecapEntry style={{ marginHorizontal: PAD, marginTop: space.xl }} />}
            {!isMe && <Button label="Friends · Remove" kind="secondary" onPress={() => removeFriend(userId)} style={{ marginHorizontal: PAD, marginTop: space.lg }} />}

            {/* Tabs */}
            <View style={{ flexDirection: 'row', marginHorizontal: PAD, marginTop: space.lg, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
              {([['ranked', 'Ranked spots'], ['reviews', 'Reviews'], ['photos', 'Photos']] as const).map(([k, label]) => {
                const on = tab === k;
                return (
                  <Tap key={k} onPress={() => setTab(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: on ? color.maroon : 'transparent', marginBottom: -1 }}>
                    <T style={{ fontFamily: on ? font.semibold : font.body, fontSize: 17, color: on ? color.maroon : color.ink }}>{label}</T>
                  </Tap>
                );
              })}
            </View>

            {tab === 'ranked' && (
              <View style={{ paddingHorizontal: PAD }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: space.lg }}>
                  <View style={{ flex: 1 }}>
                    <T style={{ fontFamily: font.bold, fontSize: 24, lineHeight: 30, letterSpacing: -0.4 }}>{isMe ? 'Your rankings' : `${first}’s rankings`}</T>
                    <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>Ranked by {isMe ? 'your' : 'their'} ratings</T>
                  </View>
                  {cuisineList.length > 1 && (
                    <Tap onPress={() => setPicking((v) => !v)} accessibilityLabel={`Filter by cuisine: ${cuisine ?? 'all cuisines'}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44 }}>
                      <T numberOfLines={1} style={{ fontSize: 16, maxWidth: 150 }}>{cuisine ?? 'All cuisines'}</T>
                      <Icon name="chevronDown" size={16} strokeWidth={2} />
                    </Tap>
                  )}
                </View>
                {picking && (
                  <View style={{ alignSelf: 'flex-end', width: 220, marginTop: 4, borderRadius: 10, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, overflow: 'hidden' }}>
                    {[null, ...cuisineList].map((c) => (
                      <Tap key={c ?? 'all'} onPress={() => { setCuisine(c); setPicking(false); setAll(false); }} style={{ height: 44, paddingHorizontal: 14, justifyContent: 'center' }}>
                        <T style={{ fontSize: 15, fontFamily: cuisine === c ? font.semibold : font.body, color: cuisine === c ? color.maroon : color.ink }}>{c ?? 'All cuisines'}</T>
                      </Tap>
                    ))}
                  </View>
                )}
                {rankedShown.length === 0 ? (
                  <Empty text={isMe ? 'Rank a place you’ve eaten at and it shows up here.' : `${first} hasn’t ranked anywhere yet.`} />
                ) : (
                  <View style={{ marginTop: space.sm }}>
                    {(all ? rankedShown : rankedShown.slice(0, 3)).map((r, i) => (
                      <RankedRow key={r.id} rating={r} rank={ranked.indexOf(r) + 1} first={i === 0} />
                    ))}
                  </View>
                )}
                {rankedShown.length > 3 && (
                  <Tap onPress={() => setAll((v) => !v)} accessibilityLabel={all ? 'Show fewer' : `See all ${rankedShown.length} spots`} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, height: 44, marginTop: space.xs }}>
                    <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>{all ? 'Show top 3' : `See all ${rankedShown.length} spots`}</T>
                    {!all && <Icon name="arrowRight" size={17} color={color.maroon} strokeWidth={1.9} />}
                  </Tap>
                )}
                {isMe && (
                  <Tap onPress={() => router.push('/rate')} accessibilityLabel="Add a review" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, height: 48, borderRadius: 10, borderWidth: 1.5, borderColor: color.maroon, marginTop: space.lg }}>
                    <Icon name="plus" size={18} color={color.maroon} strokeWidth={2} />
                    <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>Add a review</T>
                  </Tap>
                )}
              </View>
            )}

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

function RankedRow({ rating, rank, first }: { rating: Rating; rank: number; first?: boolean }) {
  const { restaurant } = useStore();
  const p = restaurant(rating.restaurantId);
  const meta = rating.dish ? `ORDERED ${rating.dish.toUpperCase()}` : `VISITED ${new Date(rating.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }).toUpperCase()}`;
  return (
    <Tap onPress={() => router.push(`/post/${rating.id}`)} accessibilityLabel={`Number ${rank}, ${p.name}, your rating ${rating.score.toFixed(1)}`} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingVertical: 12, borderTopWidth: first ? 0 : 1, borderTopColor: color.lineStrong }}>
      <View>
        {rating.photoUri ? <PlaceThumbPhoto uri={rating.photoUri} /> : <PlaceThumb place={p} size={84} />}
        <View style={{ position: 'absolute', top: 0, left: 0, paddingHorizontal: 7, paddingVertical: 2, borderTopLeftRadius: 10, borderBottomRightRadius: 8, backgroundColor: 'rgba(25,25,23,0.78)' }}>
          <T style={{ fontFamily: font.bold, fontSize: 14, color: color.white }}>#{rank}</T>
        </View>
      </View>
      <View style={{ flex: 1 }}>
        <T numberOfLines={2} style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 23 }}>{p.name}</T>
        <T numberOfLines={1} style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>{p.cuisine} · {p.neighborhood}</T>
        <T numberOfLines={1} style={{ fontFamily: font.mono, fontSize: 12.5, lineHeight: 18, letterSpacing: 0.6, color: color.inkSoft, marginTop: 2 }}>{meta}</T>
      </View>
      <Score value={rating.score} size="md" big />
    </Tap>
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
