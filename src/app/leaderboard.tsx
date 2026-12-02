import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Avatar, T, Tap } from '../components/ui';
import { useStore } from '../data/store';
import { monthName, standings, type Period } from '../data/leaderboard';
import { color, font, space } from '../theme';

const PAD = 18;
export default function Leaderboard() {
  const insets = useSafeAreaInsets();
  const { me, ratings, friendsOf, user } = useStore();
  const [period, setPeriod] = useState<Period>('month');
  const [info, setInfo] = useState(false);
  const now = useMemo(() => new Date(), []);
  const friends = friendsOf(me.id);
  const first = (id: string) => user(id).name.split(' ')[0];

  const rows = useMemo(() => standings(ratings, [me.id, ...friends], period, now, (id) => user(id).name), [ratings, me.id, friends, period, now, user]);
  const anyone = rows.some((r) => r.spots > 0);
  const mine = rows.find((r) => r.userId === me.id)!;

  // "3 more places to tie Omar." Only when you're behind someone.
  const ahead = rows.filter((r) => r.spots > mine.spots).pop();
  const progress = friends.length && anyone && ahead
    ? `${ahead.spots - mine.spots} more ${ahead.spots - mine.spots === 1 ? 'place' : 'places'} to tie ${first(ahead.userId)}.`
    : friends.length && anyone && mine.rank === 1 && mine.spots > 0
      ? rows.filter((r) => r.rank === 1).length > 1 ? 'You’re tied for first.' : 'You’re in first.'
      : null;

  return (
    <View style={{ flex: 1, backgroundColor: color.paper }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 4, paddingBottom: insets.bottom + space.xxxl }}>
        {/* Top bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: PAD - 8, height: 52 }}>
          <Tap onPress={() => (router.canGoBack() ? router.back() : router.replace('/lists'))} accessibilityLabel="Back to Lists" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 8 }}>
            <Icon name="arrowLeft" size={22} strokeWidth={1.8} />
            <T style={{ fontFamily: font.semibold, fontSize: 17 }}>Lists</T>
          </Tap>
          <Tap onPress={() => setInfo(true)} accessibilityLabel="How the leaderboard works" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="info" size={22} strokeWidth={1.7} />
          </Tap>
        </View>

        {/* Hero */}
        <View style={{ paddingHorizontal: PAD, marginTop: space.sm }}>
          <T style={{ fontFamily: font.archivo, fontSize: 44, lineHeight: 46, letterSpacing: -0.6, color: color.maroon, textTransform: 'uppercase' }}>{'Good food.\nGreat company.'}</T>
          <T style={{ fontSize: 17, lineHeight: 23, color: color.inkSoft, marginTop: space.sm }}>A little friendly competition.</T>
        </View>

        {/* The one time selector */}
        <View style={{ flexDirection: 'row', marginHorizontal: PAD, marginTop: space.lg, padding: 4, borderRadius: 12, backgroundColor: color.sunken }}>
          {([['month', 'This month'], ['all', 'All time']] as const).map(([k, label]) => {
            const on = period === k;
            return (
              <Tap key={k} onPress={() => setPeriod(k)} accessibilityLabel={`${label}${on ? ', selected' : ''}`} style={{ flex: 1, height: 40, borderRadius: 9, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? color.paper : 'transparent', borderWidth: on ? 1 : 0, borderColor: color.lineStrong }}>
                <T style={{ fontFamily: on ? font.semibold : font.body, fontSize: 16, color: on ? color.ink : color.inkSoft }}>{label}</T>
              </Tap>
            );
          })}
        </View>

        <View style={{ paddingHorizontal: PAD, marginTop: space.md }}>
          {period === 'month' && <T style={{ fontFamily: font.bold, fontSize: 18, lineHeight: 24 }}>{monthName(now)}</T>}
          <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft }}>{period === 'month' ? 'Ranked by places reviewed this month' : 'Ranked by places reviewed, all time'}</T>
        </View>

        {friends.length === 0 ? (
          <Empty title="No friends here yet" body="The leaderboard is just you and your friends. Add a friend to start comparing." />
        ) : !anyone ? (
          <Empty title={period === 'month' ? 'No reviews yet this month' : 'No reviews yet'} body="Review a spot and you’ll be on the board. Friends show up as they review too." />
        ) : (
          <>
            {/* Columns */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginHorizontal: PAD, marginTop: space.lg, paddingBottom: 8, borderBottomWidth: 1, borderBottomColor: color.lineStrong }}>
              <T style={[mono, { width: 40 }]}>#</T>
              <T style={[mono, { flex: 1 }]}>FOOD EXPLORER</T>
              <T style={mono}>SPOTS</T>
            </View>
            {rows.map((r) => {
              const u = user(r.userId);
              const you = r.userId === me.id;
              const top = r.rank === 1 && r.spots > 0;
              return (
                <View
                  key={r.userId}
                  accessibilityLabel={`Rank ${r.rank}, ${u.name}${you ? ', you' : ''}, ${r.spots} ${r.spots === 1 ? 'spot' : 'spots'}`}
                  style={{ flexDirection: 'row', alignItems: 'center', minHeight: 68, paddingHorizontal: PAD, borderBottomWidth: 1, borderBottomColor: color.line, backgroundColor: you ? color.mustardTint : 'transparent', borderLeftWidth: you ? 3 : 0, borderLeftColor: color.mustard }}
                >
                  <View style={{ width: 40 - (you ? 3 : 0) }}>
                    {top ? (
                      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: color.mustard, alignItems: 'center', justifyContent: 'center' }}>
                        <T style={{ fontFamily: font.mono, fontSize: 15, color: color.ink }}>{r.rank}</T>
                      </View>
                    ) : (
                      <T style={{ fontFamily: font.mono, fontSize: 16, color: color.inkSoft, paddingLeft: 9 }}>{r.rank}</T>
                    )}
                  </View>
                  <Tap onPress={() => router.push(you ? '/me' : `/user/${r.userId}`)} accessibilityLabel={u.name} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 10 }}>
                    <Avatar user={u} size={40} />
                    <T numberOfLines={1} style={{ flex: 1, fontFamily: font.semibold, fontSize: 17 }}>
                      {u.name}
                      {you && <T style={{ fontFamily: font.body, fontSize: 17, color: color.inkSoft }}> · You</T>}
                    </T>
                  </Tap>
                  <T style={{ fontFamily: font.mono, fontSize: 18, color: top ? color.maroon : color.ink, minWidth: 40, textAlign: 'right' }}>{r.spots}</T>
                </View>
              );
            })}
            {progress && <T style={{ paddingHorizontal: PAD, marginTop: space.md, fontSize: 16, lineHeight: 22, fontFamily: font.semibold, color: color.maroon }}>{progress}</T>}
          </>
        )}

        <Tap onPress={() => router.push('/people')} accessibilityLabel="Find friends" style={{ height: 48, marginHorizontal: PAD, marginTop: space.xl, borderRadius: 12, borderWidth: 1.5, borderColor: color.maroon, flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="personPlus" size={20} color={color.maroon} strokeWidth={1.8} />
          <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.maroon }}>Find friends</T>
        </Tap>
        <T style={{ paddingHorizontal: PAD, marginTop: space.md, fontSize: 13, lineHeight: 18, color: color.inkSoft, textAlign: 'center' }}>
          Counts update each time you open this page.
        </T>
      </ScrollView>

      <Modal visible={info} transparent animationType="fade" onRequestClose={() => setInfo(false)}>
        <Pressable onPress={() => setInfo(false)} style={{ flex: 1, backgroundColor: 'rgba(25,25,23,0.4)', justifyContent: 'flex-end' }}>
          <Pressable style={{ backgroundColor: color.paper, borderTopLeftRadius: 18, borderTopRightRadius: 18, padding: PAD + 4, paddingBottom: insets.bottom + PAD }}>
            <T style={{ fontFamily: font.bold, fontSize: 21, marginBottom: space.md }}>How it works</T>
            {[
              ['What counts', 'Each restaurant you review counts once. Reviewing the same spot again doesn’t add to your total.'],
              ['The period', `“This month” runs from the 1st to the end of the month, Pacific time. “All time” counts every review.`],
              ['Ties', 'People with the same count share a rank, so ranks can go 1, 2, 2, 4.'],
              ['Who sees it', 'Only you and your friends are on your board. People who aren’t your friends never see your counts.'],
            ].map(([h, b]) => (
              <View key={h} style={{ marginBottom: space.md }}>
                <T style={{ fontFamily: font.semibold, fontSize: 16 }}>{h}</T>
                <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 2 }}>{b}</T>
              </View>
            ))}
            <Tap onPress={() => setInfo(false)} accessibilityLabel="Got it" style={{ height: 48, borderRadius: 12, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center', marginTop: space.sm }}>
              <T style={{ fontFamily: font.semibold, fontSize: 17, color: color.white }}>Got it</T>
            </Tap>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const mono = { fontFamily: font.mono, fontSize: 12, letterSpacing: 1, color: color.inkSoft } as const;

function Empty({ title, body }: { title: string; body: string }) {
  return (
    <View style={{ marginHorizontal: PAD, marginTop: space.lg, padding: 20, borderRadius: 12, backgroundColor: color.sunken }}>
      <T style={{ fontFamily: font.bold, fontSize: 18 }}>{title}</T>
      <T style={{ fontSize: 15, lineHeight: 21, color: color.inkSoft, marginTop: 4 }}>{body}</T>
    </View>
  );
}
