import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { Modal, ScrollView, Share, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useListSummaries } from '../app/(tabs)/lists';
import { standings } from '../data/leaderboard';
import { photoSource } from '../data/ownPhotos';
import { useStore } from '../data/store';
import type { Rating } from '../data/types';
import { useAppWidth } from '../layout';
import { color, font, space, PAD } from '../theme';
import { FeedCard } from './FeedCard';
import { BackBar, sectionTitle } from './Header';
import { type IconName } from './Icon';
import { Icon } from './Icon';
import { PlaceThumb } from './PlaceSheet';
import { PendingReviews } from './PendingReviews';
import { RecapEntry } from './RecapEntry';
import { Avatar, Button, Score, T, Tap } from './ui';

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

  const [tab, setTab] = useState<Tab>('photos');
  const [cuisine, setCuisine] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const [all, setAll] = useState(false);
  const [viewing, setViewing] = useState<Rating | null>(null);
  const cuisineList = [...new Set(ranked.map((r) => restaurant(r.restaurantId).cuisine))].sort();
  const rankedShown = ranked.filter((r) => !cuisine || restaurant(r.restaurantId).cuisine === cuisine);
  const photos = theirs.filter((r) => r.photoUri).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const { goal, setGoal } = useStore();
  const { mine: myLists } = useListSummaries();
  const year = new Date().getFullYear();
  const spotsThisYear = new Set(theirs.filter((r) => new Date(r.createdAt).getFullYear() === year).map((r) => r.restaurantId)).size;
  const postedThisWeek = theirs.some((r) => Date.now() - new Date(r.createdAt).getTime() < 7 * 864e5);
  const boardRank = useMemo(() => {
    const people = isMe ? [userId, ...friendsOf(userId)] : [userId];
    const rows = standings(ratings, people, 'month', new Date(), (id) => user(id).name);
    const row = rows.find((r) => r.userId === userId);
    return row && row.spots > 0 && isMe ? row.rank : undefined;
  }, [ratings, userId, isMe, friendsOf, user]);
  const streak = weekStreak(theirs.map((r) => r.createdAt));

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + space.xs, paddingBottom: space.xxxl }}>
        {/* Header: handle on the left, actions on the right */}
        {isMe || !back ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: PAD, height: 52 }}>
            <T numberOfLines={1} style={{ flex: 1, fontFamily: font.extrabold, fontSize: 24, letterSpacing: -0.5 }}>@{u.handle}</T>
            {isMe && (
              <>
                <Tap onPress={() => router.push('/new-list')} accessibilityLabel="New list" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
                  <Icon name="plus" size={24} strokeWidth={1.7} />
                </Tap>
                <Tap onPress={() => router.push('/settings')} accessibilityLabel="Settings" style={{ width: 44, height: 44, alignItems: 'flex-end', justifyContent: 'center' }}>
                  <Icon name="menu" size={24} strokeWidth={1.7} />
                </Tap>
              </>
            )}
          </View>
        ) : (
          <BackBar />
        )}

        {/* Identity: photo, then stats beside it */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 18, paddingHorizontal: PAD, marginTop: space.sm }}>
          <Tap onPress={() => (isMe ? router.push('/rate') : undefined)} accessibilityLabel={isMe ? 'Your photo. Rate a spot' : u.name}>
            <View style={{ width: 96, height: 96, borderRadius: 48, borderWidth: 2.5, borderColor: postedThisWeek ? color.maroon : color.line, alignItems: 'center', justifyContent: 'center' }}>
              <Avatar user={u} size={86} />
            </View>
            {isMe && (
              <View style={{ position: 'absolute', right: 0, bottom: 2, width: 28, height: 28, borderRadius: 14, backgroundColor: color.maroon, borderWidth: 2.5, borderColor: color.paper, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="plus" size={14} color={color.white} strokeWidth={2.6} />
              </View>
            )}
          </Tap>
          <View style={{ flex: 1 }}>
            <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 25 }}>{u.name}</T>
            <View style={{ flexDirection: 'row', marginTop: 8 }}>
              {[
                { n: canSee ? spots : '–', l: 'spots', go: () => canSee && setTab('ranked') },
                { n: friendsOf(userId).length, l: 'friends', go: () => isMe && router.push('/search?tab=people') },
                { n: canSee && boardRank ? `#${boardRank}` : '–', l: 'this month', go: () => isMe && router.push('/leaderboard') },
              ].map((x) => (
                <Tap key={x.l} onPress={x.go} accessibilityLabel={`${x.n} ${x.l}`} style={{ flex: 1 }}>
                  <T style={{ fontFamily: font.bold, fontSize: 20, lineHeight: 25 }}>{x.n}</T>
                  <T style={{ fontSize: 14, lineHeight: 18, color: color.inkSoft }}>{x.l}</T>
                </Tap>
              ))}
            </View>
          </View>
        </View>
        <View style={{ paddingHorizontal: PAD, marginTop: space.md }}>
          {u.bio ? <T style={{ fontSize: 16, lineHeight: 22 }}>{u.bio}</T> : null}
          <T style={{ fontSize: 14, lineHeight: 20, color: color.inkSoft, marginTop: 2 }}>{[u.city ?? u.school, canSee && cuisines ? `${cuisines} ${cuisines === 1 ? 'cuisine' : 'cuisines'} tried` : null].filter(Boolean).join(' · ')}</T>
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
          </View>
        ) : (
          <>
            {/* Actions */}
            <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: PAD, marginTop: space.md }}>
              {isMe ? (
                <>
                  <SoftButton label="Edit profile" onPress={() => router.push('/edit-profile')} />
                  <SoftButton label="Share profile" onPress={() => Share.share({ message: `Find me on Sufra: @${u.handle}` }).catch(() => {})} />
                  <SoftButton icon="personPlus" label="Find friends" onPress={() => router.push('/search?tab=people')} />
                </>
              ) : (
                <SoftButton label="Friends ✓ · Remove" onPress={() => removeFriend(userId)} />
              )}
            </View>

            {/* Highlights: your lists as circles */}
            {isMe && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginTop: space.lg }} contentContainerStyle={{ paddingHorizontal: PAD - 2, gap: 14 }}>
                <Highlight label="New" onPress={() => router.push('/new-list')}>
                  <Icon name="plus" size={26} strokeWidth={1.6} />
                </Highlight>
                {myLists.map((l) => (
                  <Highlight key={l.id} label={l.name} onPress={() => router.push(`/list/${l.id}`)}>
                    {l.placeIds[0] ? <PlaceThumb place={restaurant(l.placeIds[0])} size={64} rounded={32} /> : <Icon name={l.id === 'want' ? 'bookmark' : 'lists'} size={22} color={color.maroon} strokeWidth={1.7} />}
                  </Highlight>
                ))}
              </ScrollView>
            )}

            {/* Streak + leaderboard */}
            <View style={{ flexDirection: 'row', gap: 10, paddingHorizontal: PAD, marginTop: space.lg }}>
              <Tile icon="trophy" label="Leaderboard" value={boardRank ? `#${boardRank} this month` : 'Rate to join'} onPress={() => router.push('/leaderboard')} />
              <Tile icon="trend" label="Streak" value={`${streak} ${streak === 1 ? 'week' : 'weeks'}`} />
            </View>

            {/* Yearly goal */}
            {isMe && (
              <View style={{ marginHorizontal: PAD, marginTop: space.md, padding: 16, borderRadius: 12, borderWidth: 1, borderColor: color.lineStrong }}>
                {goal && goal.year === year ? (
                  <>
                    <View style={{ flexDirection: 'row', alignItems: 'baseline' }}>
                      <T style={{ flex: 1, fontFamily: font.bold, fontSize: 18 }}>Your {year} goal</T>
                      <T style={{ fontFamily: font.mono, fontSize: 15 }}>{spotsThisYear}/{goal.target}</T>
                    </View>
                    <View style={{ height: 10, borderRadius: 5, backgroundColor: color.sunken, marginTop: 10, overflow: 'hidden' }}>
                      <View style={{ width: `${Math.min(100, (spotsThisYear / goal.target) * 100)}%`, height: 10, borderRadius: 5, backgroundColor: color.mustard }} />
                    </View>
                    <T style={{ fontSize: 14, color: color.inkSoft, marginTop: 6 }}>{spotsThisYear >= goal.target ? 'Goal reached. Mabrook!' : `${goal.target - spotsThisYear} more ${goal.target - spotsThisYear === 1 ? 'spot' : 'spots'} to go.`}</T>
                  </>
                ) : (
                  <>
                    <T style={{ fontFamily: font.bold, fontSize: 18 }}>Set a {year} goal</T>
                    <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>You’ve tried {spotsThisYear} {spotsThisYear === 1 ? 'spot' : 'spots'} this year. How many are you aiming for?</T>
                    <View style={{ flexDirection: 'row', gap: 8, marginTop: 12 }}>
                      {[20, 50, 100].map((n) => (
                        <Tap key={n} onPress={() => setGoal(n)} accessibilityLabel={`Set goal to ${n} spots`} style={{ height: 40, minWidth: 64, paddingHorizontal: 14, borderRadius: 20, borderWidth: 1, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center' }}>
                          <T style={{ fontFamily: font.semibold, fontSize: 16 }}>{n}</T>
                        </Tap>
                      ))}
                    </View>
                  </>
                )}
              </View>
            )}

            {isMe && <PendingReviews style={{ marginHorizontal: PAD, marginTop: space.xl }} />}
            {isMe && <RecapEntry style={{ marginHorizontal: PAD, marginTop: space.xl }} />}

            {/* Tabs */}
            <View style={{ flexDirection: 'row', marginHorizontal: PAD, marginTop: space.lg, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
              {([['photos', 'Photos', 'grid'], ['ranked', 'Ranked spots', 'list'], ['reviews', 'Reviews', 'comment']] as const).map(([k, label, icon]) => {
                const on = tab === k;
                return (
                  <Tap key={k} onPress={() => setTab(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: 1, height: 48, alignItems: 'center', justifyContent: 'center', borderBottomWidth: 2.5, borderBottomColor: on ? color.maroon : 'transparent', marginBottom: -1 }}>
                    <Icon name={icon} size={23} color={on ? color.maroon : color.inkSoft} strokeWidth={1.7} />
                  </Tap>
                );
              })}
            </View>

            {tab === 'ranked' && (
              <View style={{ paddingHorizontal: PAD }}>
                <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: space.lg }}>
                  <View style={{ flex: 1 }}>
                    <T style={{ ...sectionTitle }}>{isMe ? 'Your rankings' : `${first}’s rankings`}</T>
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

/** Consecutive weeks (ending this week or last) with at least one review. */
function weekStreak(dates: string[]) {
  const wk = (d: Date) => Math.floor((d.getTime() - new Date(2024, 0, 1).getTime()) / (7 * 864e5));
  const weeks = new Set(dates.map((d) => wk(new Date(d))));
  let w = wk(new Date());
  if (!weeks.has(w)) w -= 1;
  let n = 0;
  while (weeks.has(w)) {
    n += 1;
    w -= 1;
  }
  return n;
}

function SoftButton({ label, onPress, icon }: { label: string; onPress: () => void; icon?: IconName }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ flex: icon ? 0 : 1, width: icon ? 44 : undefined, height: 40, borderRadius: 10, backgroundColor: color.sunken, alignItems: 'center', justifyContent: 'center' }}>
      {icon ? <Icon name={icon} size={19} strokeWidth={1.8} /> : <T style={{ fontFamily: font.semibold, fontSize: 15 }}>{label}</T>}
    </Tap>
  );
}

function Highlight({ label, onPress, children }: { label: string; onPress: () => void; children: ReactNode }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 74, alignItems: 'center' }}>
      <View style={{ width: 70, height: 70, borderRadius: 35, borderWidth: 1.5, borderColor: color.lineStrong, alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>{children}</View>
      <T numberOfLines={1} style={{ fontSize: 13, marginTop: 5 }}>{label}</T>
    </Tap>
  );
}

function Tile({ icon, label, value, onPress }: { icon: IconName; label: string; value: string; onPress?: () => void }) {
  return (
    <Tap onPress={onPress ?? (() => {})} accessibilityLabel={`${label}: ${value}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: color.lineStrong }}>
      <Icon name={icon} size={26} color={color.maroon} strokeWidth={1.7} />
      <View style={{ flex: 1 }}>
        <T style={{ fontSize: 13, color: color.inkSoft }}>{label}</T>
        <T numberOfLines={1} style={{ fontFamily: font.bold, fontSize: 16 }}>{value}</T>
      </View>
    </Tap>
  );
}
