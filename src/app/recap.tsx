// Monthly recap, told as story cards. Tap the right side for next, the left side for back,
// hold to pause. Each card auto-advances after a few seconds.
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { Pressable, Share, View } from 'react-native';
import Animated, { Easing, cancelAnimation, useAnimatedStyle, useReducedMotion, useSharedValue, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { Icon } from '../components/Icon';
import { Avatar, Photo, Score, T, Tap } from '../components/ui';
import type { Recap } from '../data/recap';
import { useMyRecap } from '../data/useRecap';
import { fmtMiles, useStore } from '../data/store';
import { useAppWidth } from '../layout';
import { CSS_EASE_OUT } from '../motion';
import { color, font, radius, space } from '../theme';

const CARD_MS = 6000;

const money = (n: number, cents = false) => '$' + (cents ? n.toFixed(2) : Math.round(n).toLocaleString('en-US'));

// One accent: the opening card is rust; the rest are white, light grey or near-black.
const GROUNDS = {
  maroon: { bg: color.maroon, fg: color.white, soft: 'rgba(255,255,255,0.8)' },
  paper: { bg: color.paper, fg: color.ink, soft: color.inkSoft },
  ochre: { bg: color.sunken, fg: color.ink, soft: color.inkSoft },
  olive: { bg: color.ink, fg: color.white, soft: 'rgba(255,255,255,0.75)' },
  blush: { bg: color.sunken, fg: color.ink, soft: color.inkSoft },
  ink: { bg: color.ink, fg: color.white, soft: color.lineStrong },
} as const;
type Ground = (typeof GROUNDS)[keyof typeof GROUNDS];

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
    <View style={{ flex: 1, backgroundColor: g.bg }}>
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
              Sufra · {recap.monthName} recap
            </T>
            <Tap onPress={() => router.back()} accessibilityLabel="Close recap" hitSlop={12}>
              <Icon name="close" size={24} color={g.fg} />
            </Tap>
          </View>

          <Animated.View key={i} style={[{ flex: 1, justifyContent: 'center' }, enter(reduced, 0)]}>
            {card.body(g, reduced)}
          </Animated.View>

          <T v="caption" style={{ color: g.soft, textAlign: 'center' }}>
            {i < n - 1 ? 'Tap for next' : ' '}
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

type Card = { ground: Ground; body: (g: Ground, reduced: boolean) => ReactNode };

const Big = ({ children, g }: { children: ReactNode; g: Ground }) => (
  <T style={{ fontFamily: font.displayBold, fontSize: 96, lineHeight: 96, letterSpacing: -3, color: g.fg }}>{children}</T>
);
const Head = ({ children, g }: { children: ReactNode; g: Ground }) => (
  <T v="display" style={{ color: g.fg }}>
    {children}
  </T>
);
const Line = ({ children, g, top = space.md }: { children: ReactNode; g: Ground; top?: number }) => (
  <T v="body" style={{ color: g.soft, marginTop: top }}>
    {children}
  </T>
);

function makeCards(r: Recap): Card[] {
  const cards: Card[] = [];
  const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

  cards.push({
    ground: GROUNDS.maroon,
    body: (g, rd) => (
      <View>
        <T style={{ fontFamily: font.displayBold, fontSize: 56, lineHeight: 60, letterSpacing: -1.5, color: g.fg }}>Your {r.monthName}, plated.</T>
        <Follow reduced={rd}>
          <Line g={g} top={space.lg}>
            {plural(r.ratings.length, 'rating')}, {plural(r.places, 'spot')}, one month. Here’s how you ate.
          </Line>
        </Follow>
      </View>
    ),
  });

  cards.push({
    ground: GROUNDS.paper,
    body: (g, rd) => (
      <View>
        <T v="title" style={{ color: g.soft }}>You ate at</T>
        <Big g={g}>{r.places}</Big>
        <Head g={g}>halal spots</Head>
        <Follow reduced={rd}>
          <Line g={g}>
            {r.firsts === r.places ? 'Every single one was new to you.' : `${plural(r.firsts, 'was', 'were')} new to you.`}
            {r.certifiedShare > 0 ? ` ${Math.round(r.certifiedShare * 100)}% were certified halal.` : ''}
          </Line>
        </Follow>
      </View>
    ),
  });

  cards.push({
    ground: GROUNDS.ochre,
    body: (g, rd) => <TopSpot r={r} g={g} reduced={rd} />,
  });

  const maxC = r.cuisines[0]?.count ?? 1;
  cards.push({
    ground: GROUNDS.olive,
    body: (g, rd) => (
      <View>
        <Head g={g}>{r.cuisines.length > 1 ? `${r.cuisines.length} cuisines, one month` : `All ${r.cuisines[0].name}, all month`}</Head>
        <View style={{ marginTop: space.xl, gap: space.md }}>
          {r.cuisines.slice(0, 5).map((c, k) => (
            <Follow key={c.name} reduced={rd} step={k + 1}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <T v="bodyStrong" numberOfLines={1} style={{ width: 140, color: g.fg }}>
                  {c.name}
                </T>
                <View style={{ flex: 1, height: 12, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.2)' }}>
                  <View style={{ width: `${(c.count / maxC) * 100}%`, height: 12, borderRadius: 6, backgroundColor: g.fg }} />
                </View>
                <T v="smallStrong" style={{ width: 16, textAlign: 'right', color: g.fg }}>
                  {c.count}
                </T>
              </View>
            </Follow>
          ))}
        </View>
        <Follow reduced={rd} step={6}>
          <Line g={g} top={space.xl}>
            Most of your month tasted like {r.cuisines[0].name}.
          </Line>
        </Follow>
      </View>
    ),
  });

  // Money spent on food.
  cards.push({
    ground: GROUNDS.paper,
    body: (g, rd) => (
      <View>
        <T v="title" style={{ color: g.soft }}>Spent on food</T>
        <Big g={g}>{money(r.spend.total)}</Big>
        <Head g={g}>about {money(r.spend.perVisit)} a visit</Head>
        <Follow reduced={rd}>
          <Line g={g}>
            {plural(r.spend.visits, 'visit')} this month.
            {r.spend.ordered > 0 ? ` ${money(r.spend.ordered, true)} of it was ordered in Sufra.` : ''}
          </Line>
        </Follow>
        <Follow reduced={rd} step={2}>
          <T v="small" style={{ color: g.soft, marginTop: space.lg }}>
            Estimated from each spot’s price range (about {money(12)}, {money(22)} or {money(40)} a person for $, $$ and $$$){r.spend.ordered > 0 ? ', plus your Sufra orders at their real total' : ''}.
          </T>
        </Follow>
      </View>
    ),
  });

  if (r.dishes.length > 0) {
    cards.push({
      ground: GROUNDS.paper,
      body: (g, rd) => (
        <View>
          <T v="title" style={{ color: g.soft }}>On your plate</T>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm, marginTop: space.lg }}>
            {r.dishes.map((d, k) => (
              <Follow key={d} reduced={rd} step={k}>
                <View style={{ paddingHorizontal: space.lg, paddingVertical: space.sm, borderRadius: radius.pill, backgroundColor: color.card, borderWidth: 1, borderColor: color.lineStrong }}>
                  <T style={{ fontFamily: font.display, fontSize: 24, lineHeight: 28, color: color.ink }}>{d}</T>
                </View>
              </Follow>
            ))}
          </View>
        </View>
      ),
    });
  }

  cards.push({
    ground: GROUNDS.maroon,
    body: (g, rd) => (
      <View>
        <T v="title" style={{ color: g.soft }}>You went</T>
        <Big g={g}>{Math.round(r.miles)}</Big>
        <Head g={g}>miles for halal food</Head>
        <Follow reduced={rd}>
          <Line g={g}>
            Round trips from campus. The farthest was {r.farthest.place.name}, {fmtMiles(r.farthest.miles)} away.
          </Line>
        </Follow>
      </View>
    ),
  });

  if (r.twin) {
    const twin = r.twin;
    cards.push({
      ground: GROUNDS.blush,
      body: (g, rd) => (
        <View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: space.lg }}>
            <Avatar user={twin.user} size={72} />
          </View>
          <Head g={g}>{twin.user.name.split(' ')[0]} is your food twin</Head>
          <Follow reduced={rd}>
            <Line g={g}>
              You both went to {twin.shared.length === 1 ? twin.shared[0].name : `${twin.shared.length} of the same spots`}
              {twin.shared.length > 1 ? `: ${twin.shared.map((p) => p.name).join(', ')}.` : '.'}
            </Line>
          </Follow>
        </View>
      ),
    });
  }

  cards.push({
    ground: GROUNDS.ink,
    body: (g, rd) => (
      <View>
        <T v="title" style={{ color: g.soft }}>This month you were</T>
        <T style={{ fontFamily: font.displayBold, fontSize: 56, lineHeight: 60, letterSpacing: -1.5, color: g.fg, marginTop: space.sm }}>{r.persona.name}</T>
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
      </View>
    ),
  });

  cards.push({
    ground: GROUNDS.paper,
    body: (g, rd) => <Summary r={r} g={g} reduced={rd} />,
  });

  return cards;
}

function TopSpot({ r, g, reduced }: { r: Recap; g: Ground; reduced: boolean }) {
  const w = useAppWidth() - space.xl * 2;
  return (
    <View>
      <T v="title" style={{ color: g.soft }}>Your #1 this month</T>
      <View style={{ marginTop: space.md, borderRadius: radius.lg, overflow: 'hidden' }}>
        <Photo uri={r.top.rating.photoUri} width={w} height={Math.round(w * 0.5)} alt={`Food at ${r.top.place.name}`} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.lg }}>
        <View style={{ flex: 1 }}>
          <Head g={g}>{r.top.place.name}</Head>
          <T v="small" style={{ color: g.soft, marginTop: space.xs }}>
            {r.top.place.cuisine} · {r.top.place.neighborhood}
          </T>
        </View>
        <Score value={r.top.rating.score} size="lg" />
      </View>
      {r.top.rating.review ? (
        <Follow reduced={reduced}>
          <T v="quote" style={{ marginTop: space.lg, color: g.fg }}>
            “{r.top.rating.review}”
          </T>
        </Follow>
      ) : null}
    </View>
  );
}

function Summary({ r, g, reduced }: { r: Recap; g: Ground; reduced: boolean }) {
  const [note, setNote] = useState<string>();
  const text = [
    `My ${r.monthName} on Sufra`,
    `${r.places} halal spots · ${r.cuisines.length} cuisines · ${Math.round(r.miles)} miles`,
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
    ['Average', r.avg.toFixed(1)],
  ];

  return (
    <View>
      <View style={{ borderRadius: radius.lg, borderWidth: 1, borderColor: color.line, backgroundColor: color.card, padding: space.xl }}>
        <T v="eyebrow" style={{ color: color.maroon }}>Sufra · {r.monthName}</T>
        <T v="display" style={{ marginTop: space.sm }}>{r.persona.name}</T>
        <View style={{ flexDirection: 'row', marginTop: space.lg }}>
          {rows.map(([l, v]) => (
            <View key={l} style={{ flex: 1 }}>
              <T style={{ fontFamily: font.displayBold, fontSize: 24, lineHeight: 28, color: color.ink }}>{v}</T>
              <T v="caption">{l}</T>
            </View>
          ))}
        </View>
        <View style={{ height: 1, backgroundColor: color.line, marginVertical: space.lg }} />
        <T v="caption">Your #1</T>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: space.xs }}>
          <T v="heading" style={{ flex: 1 }} numberOfLines={1}>
            {r.top.place.name}
          </T>
          <Score value={r.top.rating.score} size="sm" />
        </View>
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
