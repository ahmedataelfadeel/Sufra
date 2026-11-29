// Monthly recap, "<Month>'s Plates", told as full-screen story cards. Swipe or tap the right
// side for next, the left side for back, hold to pause. Each card auto-advances after a few seconds.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, Share, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '../components/Icon';
import { Napkin, Plate, Stack, Swirl, Ticks } from '../components/RecapArt';
import { Avatar, Photo, Score, T, Tap } from '../components/ui';
import type { Recap } from '../data/recap';
import { useMyRecap } from '../data/useRecap';
import { fmtMiles, useStore } from '../data/store';
import { useAppWidth } from '../layout';
import { CSS_EASE_OUT } from '../motion';
import { color, font, radius, space } from '../theme';

const CARD_MS = 6000;

const money = (n: number, cents = false) => '$' + (cents ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));

// One accent. Cards alternate rust, near-black, white and light grey; the graphics are plates.
type Ground = { bg: string; fg: string; soft: string; accent: string };
const GROUNDS = {
  rust: { bg: color.maroon, fg: color.white, soft: 'rgba(255,255,255,0.8)', accent: color.white },
  ink: { bg: color.ink, fg: color.white, soft: 'rgba(255,255,255,0.7)', accent: color.white },
  paper: { bg: color.paper, fg: color.ink, soft: color.inkSoft, accent: color.maroon },
  sunken: { bg: color.sunken, fg: color.ink, soft: color.inkSoft, accent: color.maroon },
} satisfies Record<string, Ground>;

export default function RecapScreen() {
  const recap = useMyRecap();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const params = useLocalSearchParams<{ card?: string }>();
  const [i, setI] = useState(() => Number(params.card ?? 0) || 0);
  const progress = useSharedValue(0);

  const cards = useMemo(() => (recap ? makeCards(recap) : []), [recap]);
  const n = cards.length;

  const next = useCallback(() => setI((x) => Math.min(x + 1, n - 1)), [n]);
  const back = useCallback(() => setI((x) => Math.max(x - 1, 0)), []);

  // Progress runs on the UI thread; the card only changes once, when it finishes.
  const run = useCallback(
    (from: number) => {
      if (i >= n - 1) {
        progress.set(1);
        return;
      }
      progress.set(from);
      progress.set(
        withTiming(1, { duration: CARD_MS * (1 - from), easing: Easing.linear }, (done) => {
          if (done) scheduleOnRN(next);
        }),
      );
    },
    [i, n, next, progress],
  );

  useEffect(() => {
    run(0);
    return () => cancelAnimation(progress);
  }, [i, run, progress]);

  // Horizontal swipes move between cards; taps still work through the Pressable.
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) > 14 && Math.abs(s.dx) > Math.abs(s.dy),
        onPanResponderRelease: (_, s) => {
          if (s.dx < -40) next();
          else if (s.dx > 40) back();
        },
      }),
    [next, back],
  );

  const fill = useAnimatedStyle(() => ({ width: `${progress.get() * 100}%` }));

  if (!recap) {
    return (
      <View style={{ flex: 1, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
        <T v="title" style={{ textAlign: 'center' }}>Your recap shows up after a few ratings</T>
        <T v="body" style={{ textAlign: 'center', marginTop: space.sm, color: color.inkSoft }}>
          Rate two or more places this month and we’ll put your month together.
        </T>
        <Tap onPress={() => router.back()} style={{ marginTop: space.xl }}>
          <T v="bodyStrong" style={{ color: color.maroon }}>Close</T>
        </Tap>
      </View>
    );
  }

  const card = cards[i];
  const g = card.ground;

  return (
    <View style={{ flex: 1, backgroundColor: g.bg }} {...swipe.panHandlers}>
      {/* Tap zones: left third goes back, the rest goes forward; holding pauses. */}
      <Pressable
        style={{ flex: 1 }}
        accessibilityRole="button"
        accessibilityLabel="Next card"
        onPressIn={() => cancelAnimation(progress)}
        onPressOut={() => run(progress.get())}
        onPress={(e) => (e.nativeEvent.locationX < 120 ? back() : next())}
      >
        <View style={{ flex: 1, paddingTop: insets.top + space.md, paddingBottom: insets.bottom + space.xl, paddingHorizontal: space.xl }}>
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {cards.map((_, k) => (
              <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: g.soft, opacity: 0.35, overflow: 'hidden' }} />
            ))}
          </View>
          <View style={{ position: 'absolute', top: insets.top + space.md, left: space.xl, right: space.xl, flexDirection: 'row', gap: space.xs }} pointerEvents="none">
            {cards.map((_, k) => (
              <View key={k} style={{ flex: 1, height: 4, borderRadius: 2, overflow: 'hidden' }}>
                {k < i ? (
                  <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: g.fg }} />
                ) : k === i ? (
                  <Animated.View style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, backgroundColor: g.fg }, fill]} />
                ) : null}
              </View>
            ))}
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.md }}>
            <T v="eyebrow" style={{ flex: 1, color: g.soft }}>
              {recap.monthName}’s Plates
            </T>
            <Tap onPress={() => router.back()} accessibilityLabel="Close recap" hitSlop={12}>
              <Icon name="close" size={24} color={g.fg} />
            </Tap>
          </View>

          <Animated.View key={i} style={[{ flex: 1, justifyContent: 'center' }, enter(reduced, 0)]}>
            {card.body(g, reduced)}
          </Animated.View>

          <T v="caption" style={{ color: g.soft, textAlign: 'center' }}>
            {i < n - 1 ? 'Swipe or tap for next' : ' '}
          </T>
        </View>
      </Pressable>
    </View>
  );
}

// ── Motion: the card's content rises in; supporting lines follow the headline ─

// A CSS animation that plays on mount (each card remounts by key). Layout animations are
// avoided here because on web they take the element out of flow while running.
function enter(reduced: boolean, delay: number) {
  return {
    animationName: {
      from: { opacity: 0, transform: [{ translateY: reduced ? 0 : 12 }] },
      to: { opacity: 1, transform: [{ translateY: 0 }] },
    },
    animationDuration: 240,
    animationDelay: delay,
    animationTimingFunction: CSS_EASE_OUT,
    animationFillMode: 'backwards',
  } as const;
}

function Follow({ children, reduced, step = 1 }: { children: ReactNode; reduced: boolean; step?: number }) {
  return <Animated.View style={enter(reduced, 80 * step)}>{children}</Animated.View>;
}

// ── Cards ───────────────────────────────────────────────────────────────────

type Card = { ground: Ground; label: string; body: (g: Ground, reduced: boolean) => ReactNode };

const Big = ({ children, g, size = 128 }: { children: ReactNode; g: Ground; size?: number }) => (
  <T style={{ fontFamily: font.extrabold, fontSize: size, lineHeight: size * 1.02, letterSpacing: -size * 0.04, color: g.accent, textAlign: 'center' }} numberOfLines={1} adjustsFontSizeToFit>
    {children}
  </T>
);
const Kicker = ({ children, g }: { children: ReactNode; g: Ground }) => (
  <T style={{ fontFamily: font.extrabold, fontSize: 22, lineHeight: 26, letterSpacing: -0.4, color: g.fg, textAlign: 'center' }}>{children}</T>
);
const Head = ({ children, g, size = 40 }: { children: ReactNode; g: Ground; size?: number }) => (
  <T style={{ fontFamily: font.extrabold, fontSize: size, lineHeight: size * 1.05, letterSpacing: -size * 0.03, color: g.fg, textAlign: 'center' }}>{children}</T>
);
const Line = ({ children, g, top = space.md }: { children: ReactNode; g: Ground; top?: number }) => (
  <T style={{ fontFamily: font.semibold, fontSize: 15, lineHeight: 21, color: g.soft, marginTop: top, textAlign: 'center' }}>{children}</T>
);

function makeCards(r: Recap): Card[] {
  const cards: Card[] = [];
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  cards.push({ ground: GROUNDS.ink, label: 'Intro', body: (g, rd) => <Opener r={r} g={g} reduced={rd} /> });

  // The contents card is filled in at the end, once we know which cards made it.
  const contents: Card = { ground: GROUNDS.rust, label: 'Contents', body: () => null };
  cards.push(contents);

  cards.push({
    ground: GROUNDS.paper,
    label: 'Your spots',
    body: (g, rd) => (
      <Center>
        <Kicker g={g}>You ate at</Kicker>
        <Big g={g}>{r.places}</Big>
        <Head g={g} size={32}>halal spots</Head>
        <Follow reduced={rd}>
          <Line g={g}>
            {r.firsts === r.places ? 'Every single one was new to you.' : `${plural(r.firsts, 'was', 'were')} new to you.`}
            {r.certifiedShare > 0 ? ` ${Math.round(r.certifiedShare * 100)}% were certified halal.` : ''}
          </Line>
        </Follow>
        <Follow reduced={rd} step={2}>
          <View style={{ marginTop: space.xl, alignItems: 'center' }}>
            <Stack count={r.ratings.length} width={180} color={g.accent} />
            <T style={{ fontFamily: font.bold, fontSize: 12, color: g.soft, marginTop: space.sm }}>{plural(r.ratings.length, 'plate')} ranked</T>
          </View>
        </Follow>
      </Center>
    ),
  });

  cards.push({ ground: GROUNDS.sunken, label: 'Your #1 plate', body: (g, rd) => <TopSpot r={r} g={g} reduced={rd} /> });

  cards.push({
    ground: GROUNDS.ink,
    label: 'Top cuisines',
    body: (g, rd) => (
      <View>
        <Kicker g={g}>Your top cuisines</Kicker>
        <View style={{ marginTop: space.xl, gap: space.lg }}>
          {r.cuisines.slice(0, 5).map((c, k) => (
            <Follow key={c.name} reduced={rd} step={k + 1}>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: space.md }}>
                <T style={{ width: 40, fontFamily: font.extrabold, fontSize: 40, lineHeight: 44, color: k === 0 ? color.white : g.soft }}>{k + 1}</T>
                <T numberOfLines={1} style={{ flex: 1, fontFamily: font.extrabold, fontSize: k === 0 ? 34 : 26, lineHeight: k === 0 ? 38 : 30, letterSpacing: -0.6, color: g.fg }}>
                  {c.name}
                </T>
                <T style={{ fontFamily: font.bold, fontSize: 14, color: g.soft }}>{plural(c.count, 'spot')}</T>
              </View>
            </Follow>
          ))}
        </View>
        <Follow reduced={rd} step={6}>
          <View style={{ alignItems: 'center', marginTop: space.xl }}>
            <Swirl width={220} color={color.maroon} />
          </View>
        </Follow>
      </View>
    ),
  });

  // Money spent on food.
  cards.push({
    ground: GROUNDS.paper,
    label: 'Money spent',
    body: (g, rd) => <Money r={r} g={g} reduced={rd} />,
  });

  if (r.dishes.length > 0) {
    cards.push({
      ground: GROUNDS.rust,
      label: 'On your plate',
      body: (g, rd) => (
        <Center>
          <Kicker g={g}>On your plate</Kicker>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm, marginTop: space.xl }}>
            {r.dishes.map((d, k) => (
              <Follow key={d} reduced={rd} step={k}>
                <View style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: color.white }}>
                  <T style={{ fontFamily: font.extrabold, fontSize: 24, lineHeight: 28, letterSpacing: -0.4, color: color.maroon }}>{d}</T>
                </View>
              </Follow>
            ))}
          </View>
          <Follow reduced={rd} step={r.dishes.length + 1}>
            <Line g={g} top={space.xl}>{plural(r.dishes.length, 'dish', 'dishes')} worth remembering.</Line>
          </Follow>
        </Center>
      ),
    });
  }

  cards.push({
    ground: GROUNDS.paper,
    label: 'Miles',
    body: (g, rd) => (
      <Center>
        <Swirl width={240} color={color.maroon} />
        <Kicker g={g}>You went</Kicker>
        <Big g={g}>{Math.round(r.miles)}</Big>
        <Head g={g} size={32}>miles for halal food</Head>
        <Follow reduced={rd}>
          <Line g={g}>
            Round trips from campus. The farthest was {r.farthest.place.name}, {fmtMiles(r.farthest.miles)} away.
          </Line>
        </Follow>
      </Center>
    ),
  });

  if (r.twin) {
    const twin = r.twin;
    cards.push({
      ground: GROUNDS.sunken,
      label: 'Food twin',
      body: (g, rd) => (
        <Center>
          <View style={{ width: 200, height: 200, alignItems: 'center', justifyContent: 'center', marginBottom: space.lg }}>
            <View style={{ position: 'absolute' }}>
              <Plate size={200} rim={color.white} well={color.sunken} line={color.lineStrong} />
            </View>
            <Avatar user={twin.user} size={96} />
          </View>
          <Head g={g}>{twin.user.name.split(' ')[0]} is your food twin</Head>
          <Follow reduced={rd}>
            <Line g={g}>
              You both went to {twin.shared.length === 1 ? twin.shared[0].name : `${twin.shared.length} of the same spots`}
              {twin.shared.length > 1 ? `: ${twin.shared.map((p) => p.name).join(', ')}.` : '.'}
            </Line>
          </Follow>
        </Center>
      ),
    });
  }

  cards.push({
    ground: GROUNDS.ink,
    label: 'Your type',
    body: (g, rd) => (
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Center>
          <Kicker g={g}>This month you were</Kicker>
          <Head g={g} size={56}>{r.persona.name}</Head>
          <Follow reduced={rd}>
            <Line g={g}>{r.persona.line}</Line>
          </Follow>
          <Follow reduced={rd} step={2}>
            <Line g={g} top={space.lg}>
              Your average: {r.avg.toFixed(1)}.{' '}
              {Math.abs(r.vsEveryone) < 0.1
                ? 'Right in line with everyone else.'
                : `${Math.abs(r.vsEveryone).toFixed(1)} ${r.vsEveryone > 0 ? 'higher' : 'lower'} than everyone else on the same places.`}
            </Line>
          </Follow>
        </Center>
        <Follow reduced={rd} step={3}>
          <NapkinRow />
        </Follow>
      </View>
    ),
  });

  cards.push({ ground: GROUNDS.paper, label: 'Summary', body: (g, rd) => <Summary r={r} g={g} reduced={rd} /> });

  contents.body = (g, rd) => (
    <Center>
      {cards.slice(2).map((c, k) => (
        <Follow key={c.label} reduced={rd} step={k}>
          <T style={{ fontFamily: font.extrabold, fontSize: 30, lineHeight: 38, letterSpacing: -0.6, color: g.fg, textAlign: 'center' }}>{c.label}</T>
        </Follow>
      ))}
    </Center>
  );

  return cards;
}

function Money({ r, g, reduced: rd }: { r: Recap; g: Ground; reduced: boolean }) {
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
  const w = Math.min(useWidthOnce(), 340);
    return (
    <Center>
      <Kicker g={g}>Spent on food</Kicker>
      <Big g={g}>{money(r.spend.total)}</Big>
      <Follow reduced={rd}>
        <View style={{ marginTop: space.lg, alignItems: 'center' }}>
          <Ticks width={w} height={44} color={color.lineStrong} mark={color.maroon} at={r.spend.perVisit / 50} />
          <View style={{ width: w, flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
            <T style={{ fontFamily: font.bold, fontSize: 12, color: g.soft }}>$0</T>
            <T style={{ fontFamily: font.bold, fontSize: 12, color: g.soft }}>$50 a visit</T>
          </View>
        </View>
      </Follow>
      <Follow reduced={rd} step={2}>
        <Head g={g} size={28}>about {money(r.spend.perVisit)} a visit</Head>
        <Line g={g}>
          {plural(r.spend.visits, 'visit')} this month.
          {r.spend.ordered > 0 ? ` ${money(r.spend.ordered, true)} of it was ordered in Sufra.` : ''}
        </Line>
      </Follow>
      <Follow reduced={rd} step={3}>
        <T style={{ fontFamily: font.body, fontSize: 12, lineHeight: 17, color: g.soft, marginTop: space.lg, textAlign: 'center' }}>
          Estimated from each spot’s price range (about {money(12)}, {money(22)} or {money(40)} a person for $, $$ and $$$){r.spend.ordered > 0 ? ', plus your Sufra orders at their real total' : ''}.
        </T>
      </Follow>
    </Center>
  );
}

function NapkinRow() {
  const w = useWidthOnce();
  return (
    <View style={{ marginTop: space.xxl }}>
      <Napkin width={w} height={120} stripe={color.maroon} ground={color.ink} />
    </View>
  );
}

const Center = ({ children }: { children: ReactNode }) => <View style={{ alignItems: 'center' }}>{children}</View>;

// Cards render inside the screen, so the window width is stable for their lifetime.
function useWidthOnce() {
  return useAppWidth() - space.xl * 2;
}

function Opener({ r, g, reduced }: { r: Recap; g: Ground; reduced: boolean }) {
  const size = Math.min(useWidthOnce(), 360);
  return (
    <Center>
      <Swirl width={size * 0.8} color={g.soft} />
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', marginVertical: space.md }}>
        <View style={{ position: 'absolute' }}>
          <Plate size={size} rim={color.maroon} well={color.maroon} line="rgba(255,255,255,0.55)" />
        </View>
        <View style={{ paddingHorizontal: size * 0.16 }}>
          <T style={{ fontFamily: font.extrabold, fontSize: size * 0.15, lineHeight: size * 0.15, letterSpacing: -size * 0.006, color: color.white, textAlign: 'center' }}>
            {r.monthName}’s
          </T>
          <T style={{ fontFamily: font.extrabold, fontSize: size * 0.2, lineHeight: size * 0.2, letterSpacing: -size * 0.008, color: color.white, textAlign: 'center' }}>Plates</T>
        </View>
      </View>
      <Follow reduced={reduced}>
        <Line g={g}>
          {plural2(r.ratings.length, 'plate')} at {plural2(r.places, 'spot')}. Let’s clear the table.
        </Line>
      </Follow>
    </Center>
  );
}

const plural2 = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

function TopSpot({ r, g, reduced }: { r: Recap; g: Ground; reduced: boolean }) {
  const size = Math.min(useWidthOnce(), 300);
  const photo = size * 0.72;
  return (
    <Center>
      <Kicker g={g}>Your #1 plate</Kicker>
      <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center', marginVertical: space.lg }}>
        <View style={{ position: 'absolute' }}>
          <Plate size={size} rim={color.white} well={color.white} line={color.lineStrong} />
        </View>
        <View style={{ width: photo, height: photo, borderRadius: photo / 2, overflow: 'hidden' }}>
          <Photo uri={r.top.rating.photoUri} width={photo} height={photo} alt={`Food at ${r.top.place.name}`} />
        </View>
        <View style={{ position: 'absolute', right: 0, bottom: size * 0.06, backgroundColor: color.white, borderRadius: 30 }}>
          <Score value={r.top.rating.score} size="lg" />
        </View>
      </View>
      <Head g={g} size={34}>{r.top.place.name}</Head>
      <T style={{ fontFamily: font.semibold, fontSize: 14, color: g.soft, marginTop: space.xs, textAlign: 'center' }}>
        {r.top.place.cuisine} · {r.top.place.neighborhood}
      </T>
      {r.top.rating.review ? (
        <Follow reduced={reduced}>
          <T style={{ fontFamily: font.medium, fontSize: 16, lineHeight: 23, marginTop: space.lg, color: g.fg, textAlign: 'center' }}>“{r.top.rating.review}”</T>
        </Follow>
      ) : null}
    </Center>
  );
}

function Summary({ r, g, reduced }: { r: Recap; g: Ground; reduced: boolean }) {
  const [note, setNote] = useState<string>();
  const text = [
    `${r.monthName}’s Plates on Sufra`,
    `${r.places} halal spots · ${r.cuisines.length} cuisines · ${Math.round(r.miles)} miles · ${money(r.spend.total)} on food`,
    `#1: ${r.top.place.name} (${r.top.rating.score.toFixed(1)})`,
    `I was ${r.persona.name}.`,
  ].join('\n');

  const share = async () => {
    try {
      await Share.share({ message: text });
    } catch {
      setNote('Sharing isn’t available here. Screenshot this card instead.');
    }
  };

  const rows: [string, string][] = [
    ['Spots', String(r.places)],
    ['Cuisines', String(r.cuisines.length)],
    ['Miles', String(Math.round(r.miles))],
    ['On food', money(r.spend.total)],
  ];

  return (
    <View>
      <View style={{ borderRadius: radius.lg, backgroundColor: color.maroon, padding: space.xl, overflow: 'hidden' }}>
        <View style={{ position: 'absolute', right: -70, top: -70, opacity: 0.25 }}>
          <Plate size={200} rim={color.maroon} well={color.maroon} line={color.white} />
        </View>
        <T style={{ fontFamily: font.extrabold, fontSize: 13, letterSpacing: 0.6, color: 'rgba(255,255,255,0.8)', textTransform: 'uppercase' }}>{r.monthName}’s Plates</T>
        <T style={{ fontFamily: font.extrabold, fontSize: 36, lineHeight: 40, letterSpacing: -1, color: color.white, marginTop: space.sm }}>{r.persona.name}</T>
        <View style={{ flexDirection: 'row', marginTop: space.lg }}>
          {rows.map(([l, v]) => (
            <View key={l} style={{ flex: 1 }}>
              <T style={{ fontFamily: font.extrabold, fontSize: 24, lineHeight: 28, color: color.white }} numberOfLines={1} adjustsFontSizeToFit>
                {v}
              </T>
              <T style={{ fontFamily: font.semibold, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>{l}</T>
            </View>
          ))}
        </View>
        <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.3)', marginVertical: space.lg }} />
        <T style={{ fontFamily: font.semibold, fontSize: 12, color: 'rgba(255,255,255,0.8)' }}>Your #1</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.xs }}>
          <T style={{ flex: 1, fontFamily: font.extrabold, fontSize: 20, color: color.white }} numberOfLines={1}>
            {r.top.place.name}
          </T>
          <View style={{ backgroundColor: color.white, borderRadius: 20 }}>
            <Score value={r.top.rating.score} size="sm" />
          </View>
        </View>
        <T style={{ fontFamily: font.extrabold, fontSize: 16, color: color.white, marginTop: space.lg }}>sufra</T>
      </View>
      <Follow reduced={reduced}>
        <View style={{ flexDirection: 'row', gap: space.md, marginTop: space.xl }}>
          <Tap haptic onPress={share} style={{ flex: 1, height: 48, borderRadius: radius.md, backgroundColor: color.maroon, alignItems: 'center', justifyContent: 'center' }}>
            <T v="bodyStrong" style={{ color: color.white }}>Share</T>
          </Tap>
          <Tap onPress={() => router.back()} style={{ flex: 1, height: 48, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.card, alignItems: 'center', justifyContent: 'center' }}>
            <T v="bodyStrong">Done</T>
          </Tap>
        </View>
        {note ? (
          <T v="small" style={{ marginTop: space.md, color: g.soft, textAlign: 'center' }}>
            {note}
          </T>
        ) : null}
      </Follow>
    </View>
  );
}
