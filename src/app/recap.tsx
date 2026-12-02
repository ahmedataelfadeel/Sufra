// Monthly recap, "<Month>'s Plates", told as "The Table". The first screen is your table:
// every plate is a meal you ranked this month. Tap a plate and it lifts up and tells you
// something: your #1, your menu of cuisines, the tab, your seat, or that meal's own story.
// Inside a story, tap the right side (or swipe left) for the next plate, the left side for
// the one before. The last story is a share card.
//
// Each story is drawn on a 9:16 canvas. Only real numbers from the person's own ratings are
// shown, and anything without data is left out rather than shown as a zero.
import { router } from 'expo-router';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, Share, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { Icon } from '../components/Icon';
import { Plate3D } from '../components/Plate3D';
import { Wordmark } from '../components/Wordmark';
import { Avatar, T, Tap } from '../components/ui';
import { dishFor } from '../data/dishes';
import { monthName, type Recap } from '../data/recap';
import type { Rating, Restaurant } from '../data/types';
import { useMyRecap } from '../data/useRecap';
import { useStore } from '../data/store';
import { useAppWidth } from '../layout';
import { CSS_EASE_OUT } from '../motion';
import { font, space } from '../theme';

// The Table palette. Only these.
const C = {
  rust: '#743B29',
  saffron: '#E6B74F',
  ink: '#191917',
  paper: '#FCFAF6',
  white: '#FFFFFF',
  photo: '#EAE7E4',
  plateOnRust: '#5E2416',
} as const;

type Kind = 'top' | 'menu' | 'tab' | 'seat' | 'meal' | 'share';
type Story = { id: string; kind: Kind; rating?: Rating; bg: string; n: number };

const money = (n: number) => '$' + Math.round(n).toLocaleString('en-US');
const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const up = (s: string) => s.toUpperCase();

/** Which plate tells which story. Each story sits on a meal it's about, where there is one. */
function buildStories(r: Recap, place: (rt: Rating) => Restaurant): Story[] {
  const used = new Set<string>();
  const take = (pick?: Rating) => {
    if (pick) used.add(pick.id);
    return pick;
  };
  const free = (pred: (x: Rating) => boolean = () => true) => r.ratings.find((x) => !used.has(x.id) && pred(x));
  const topCuisine = r.cuisines[0]?.name;

  const top = take(r.top.rating)!;
  const menu = take(free((x) => place(x).cuisine === topCuisine) ?? free());
  const tab = take([...r.ratings].filter((x) => !used.has(x.id)).sort((a, b) => (place(b).price ?? 0) - (place(a).price ?? 0))[0]);
  const seat = take(free((x) => !!r.seat && (x.withIds ?? []).includes(r.seat.user.id)) ?? free());
  const meals = r.ratings.filter((x) => !used.has(x.id));

  const out: Omit<Story, 'n'>[] = [{ id: top.id, kind: 'top', rating: top, bg: C.saffron }];
  if (r.cuisines.length > 0) out.push({ id: menu?.id ?? 'menu', kind: 'menu', rating: menu, bg: C.rust });
  if (r.spend.visits > 0) out.push({ id: tab?.id ?? 'tab', kind: 'tab', rating: tab, bg: C.saffron });
  out.push({ id: seat?.id ?? 'seat', kind: 'seat', rating: seat, bg: C.rust });
  meals.forEach((m, k) => out.push({ id: m.id, kind: 'meal', rating: m, bg: C.rust }));
  out.push({ id: 'share', kind: 'share', bg: C.saffron });
  return out.map((s, k) => ({ ...s, n: k + 1 }));
}

export default function RecapScreen() {
  const recap = useMyRecap();
  const { restaurant } = useStore();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const appW = useAppWidth();
  const { height: winH } = useWindowDimensions();

  const stories = useMemo(() => (recap ? buildStories(recap, (rt) => restaurant(rt.restaurantId)) : []), [recap, restaurant]);

  const [view, setView] = useState<string>('table');
  const [seen, setSeen] = useState<Set<string>>(() => new Set());
  const [lifting, setLifting] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const idx = stories.findIndex((s) => s.id === view);
  const story = idx >= 0 ? stories[idx] : undefined;

  const show = (id: string) => {
    setView(id);
    setSeen((s) => new Set(s).add(id));
  };
  const openPlate = (id: string) => {
    if (lifting) return;
    if (reduced) return show(id);
    setLifting(id);
    timer.current = setTimeout(() => {
      setLifting(null);
      show(id);
    }, 340);
  };
  const next = () => {
    if (!story) {
      const nextUp = stories.find((s) => !seen.has(s.id));
      return nextUp?.rating ? openPlate(nextUp.id) : show(nextUp?.id ?? 'share');
    }
    if (idx < stories.length - 1) show(stories[idx + 1].id);
  };
  const back = () => {
    if (!story) return;
    if (idx === 0) setView('table');
    else show(stories[idx - 1].id);
  };
  const restart = () => {
    setSeen(new Set());
    setView('table');
  };

  const nav = useRef({ next, back });
  nav.current = { next, back };
  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) > 14 && Math.abs(s.dx) > Math.abs(s.dy),
        onPanResponderRelease: (_, s) => {
          if (s.dx < -40) nav.current.next();
          else if (s.dx > 40) nav.current.back();
        },
      }),
    [],
  );

  if (!recap) {
    return (
      <View style={{ flex: 1, backgroundColor: C.rust, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
        <T style={{ fontFamily: font.archivo, fontSize: 40, lineHeight: 42, color: C.white, textAlign: 'center' }}>YOUR TABLE IS STILL EMPTY</T>
        <T style={{ fontFamily: font.body, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: space.md, color: C.white }}>
          Rank two or more places this month and we’ll set your table.
        </T>
        <Tap onPress={() => router.back()} style={{ marginTop: space.xl }}>
          <T style={{ fontFamily: font.monoBold, fontSize: 14, color: C.saffron }}>CLOSE</T>
        </Tap>
      </View>
    );
  }

  const bg = story?.bg ?? C.rust;
  const fg = bg === C.saffron ? C.ink : C.white;
  const barH = insets.top + 10 + 3 + 4;
  const FOOT = 60;
  const availH = winH - barH - insets.bottom - (story ? FOOT : 0);
  const w = Math.min(appW, (availH * 9) / 16);
  // Stories fill the phone (up to 9:19.5) so the footer sits at the bottom with no dead band.
  const h = story ? Math.max((w * 16) / 9, Math.min(availH, (w * 19.5) / 9)) : (w * 16) / 9;
  const u = w / 390;

  return (
    <View style={{ flex: 1, backgroundColor: bg }} {...swipe.panHandlers}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: space.lg, flexDirection: 'row', gap: 4, alignSelf: 'center', width: w }}>
        {stories.map((s) => (
          <View key={s.id} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: fg, opacity: seen.has(s.id) ? 1 : 0.3 }} />
        ))}
      </View>
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={story ? 'Next plate' : 'Open the next plate'}
          onPress={(e) => (e.nativeEvent.locationX < w / 3 ? back() : next())}
          style={{ width: w, height: h, backgroundColor: bg, overflow: 'hidden' }}
        >
          <Animated.View key={view} style={[{ flex: 1 }, enter(reduced)]}>
            {!story ? (
              <YourTable r={recap} stories={stories} seen={seen} lifting={lifting} onOpen={openPlate} w={w} h={h} u={u} reduced={reduced} />
            ) : story.kind === 'top' ? (
              <TopPlate r={recap} w={w} h={h} u={u} />
            ) : story.kind === 'menu' ? (
              <Menu r={recap} u={u} h={h} />
            ) : story.kind === 'tab' ? (
              <TheTab r={recap} u={u} h={h} />
            ) : story.kind === 'seat' ? (
              <YourSeat r={recap} u={u} h={h} />
            ) : story.kind === 'meal' && story.rating ? (
              <Meal r={recap} rating={story.rating} n={story.n} total={stories.length - 1} bg={story.bg} w={w} h={h} u={u} />
            ) : (
              <ShareCard r={recap} u={u} h={h} onAgain={restart} />
            )}
          </Animated.View>
        </Pressable>
        {/* "sufra" is part of the slide (it would be in an exported image); the X and the table link are not. */}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 6, width: w, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
          <Wordmark tint={fg} size={26} />
          <View style={{ flex: 1 }} />
          {story ? (
            <Tap onPress={() => setView('table')} accessibilityLabel="Back to your table" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 4 }}>
              <Icon name="arrowLeft" size={18} color={fg} strokeWidth={1.9} />
              <T style={{ fontFamily: font.mono, fontSize: 15, letterSpacing: 1, color: fg }}>TABLE</T>
            </Tap>
          ) : null}
          <Tap onPress={() => router.back()} accessibilityLabel="Close recap" style={{ width: 44, height: 44, marginRight: -10, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="close" size={24} color={fg} />
          </Tap>
        </View>
        {story && story.n <= stories.length - 1 ? (
          <View style={{ width: w, height: FOOT, marginTop: 'auto', marginBottom: insets.bottom, paddingHorizontal: space.xl }}>
            <View style={{ height: 1, backgroundColor: fg, opacity: 0.45 }} />
            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
              <T style={{ flex: 1, fontFamily: font.mono, fontSize: 18, letterSpacing: 0.5, color: fg }} accessibilityLabel={`Plate ${story.n} of ${stories.length - 1}`}>
                {pad2(story.n)} / {pad2(stories.length - 1)}
              </T>
              {story.n === stories.length - 1 ? (
                <Tap onPress={() => setView('table')} accessibilityLabel="Back to table" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T style={{ fontFamily: font.semibold, fontSize: 18, color: fg }}>Back to table ↗</T>
                </Tap>
              ) : (
                <Tap onPress={next} accessibilityLabel="Next plate" style={{ height: 44, flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <T style={{ fontFamily: font.semibold, fontSize: 18, color: fg }}>Next plate</T>
                  <Icon name="arrowRight" size={18} color={fg} strokeWidth={1.9} />
                </Tap>
              )}
            </View>
          </View>
        ) : null}
      </View>
    </View>
  );
}

const pad2 = (n: number) => String(n).padStart(2, '0');

function enter(reduced: boolean) {
  return {
    animationName: { from: { opacity: 0, transform: [{ scale: reduced ? 1 : 0.97 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } },
    animationDuration: 260,
    animationTimingFunction: CSS_EASE_OUT,
    animationFillMode: 'backwards',
  } as const;
}

// ── Shared pieces ───────────────────────────────────────────────────────────

/** A tilted strip of paper with a label in Archivo, like tape on a scrapbook page. */
function LabelStrip({ text, bg, fg, tilt, size }: { text: string; bg: string; fg: string; tilt: number; size: number }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 4, transform: [{ rotate: `${tilt}deg` }], boxShadow: '0 3px 0 rgba(0,0,0,0.18)' }}>
      <T style={{ fontFamily: font.archivo, fontSize: size, lineHeight: size * 1.05, color: fg }}>{up(text)}</T>
    </View>
  );
}

function Sticker({ text, bg, fg, tilt, size = 13 }: { text: string; bg: string; fg: string; tilt: number; size?: number }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, transform: [{ rotate: `${tilt}deg` }], boxShadow: '0 2px 4px rgba(0,0,0,0.25)' }}>
      <T style={{ fontFamily: font.monoBold, fontSize: size, color: fg }}>{text}</T>
    </View>
  );
}

const Mono = ({ children, color: c = C.ink, size = 12, bold }: { children: ReactNode; color?: string; size?: number; bold?: boolean }) => (
  <T style={{ fontFamily: bold ? font.monoBold : font.mono, fontSize: size, lineHeight: size * 1.4, color: c }}>{children}</T>
);
const Arch = ({ children, color: c = C.ink, size }: { children: ReactNode; color?: string; size: number }) => (
  <T style={{ fontFamily: font.archivo, fontSize: size, lineHeight: size * 1.02, color: c }}>{children}</T>
);
const Say = ({ children, color: c, u }: { children: ReactNode; color: string; u: number }) => (
  <T style={{ fontFamily: font.semibold, fontSize: 16 * u, lineHeight: 22 * u, color: c }}>{children}</T>
);

// ── The table ───────────────────────────────────────────────────────────────

// Where the other plates sit around the #1, as fractions of the table area: x, y (centres), size.
const SEATS: [number, number, number][] = [
  [0.2, 0.17, 0.3],
  [0.8, 0.14, 0.27],
  [0.88, 0.47, 0.22],
  [0.13, 0.5, 0.24],
  [0.24, 0.84, 0.29],
  [0.76, 0.82, 0.31],
  [0.52, 0.1, 0.18],
  [0.5, 0.93, 0.17],
];

function YourTable(props: {
  r: Recap;
  stories: Story[];
  seen: Set<string>;
  lifting: string | null;
  onOpen: (id: string) => void;
  w: number;
  h: number;
  u: number;
  reduced: boolean;
}) {
  const { r, stories, seen, lifting, onOpen, w, h, u, reduced } = props;
  const { restaurant } = useStore();
  const plated = stories.filter((s) => s.rating);
  const [center, ...around] = plated;
  const tableTop = h * 0.2;
  const tableH = h * 0.56;
  const big = w * 0.46;
  const opened = plated.filter((s) => seen.has(s.id)).length;

  const plate = (s: Story, size: number, left: number, top: number, delay: number, tag?: ReactNode) => {
    const isLifting = lifting === s.id;
    const place = restaurant(s.rating!.restaurantId);
    const name = place.name;
    // Full until you open it; then it's eaten, and stays empty on the table.
    const eaten = seen.has(s.id) || isLifting;
    return (
      <Animated.View key={s.id} style={[{ position: 'absolute', left, top, zIndex: isLifting ? 10 : 1 }, drop(reduced, delay)]}>
        <Tap onPress={() => onOpen(s.id)} accessibilityLabel={`Plate ${s.n}, ${name}${seen.has(s.id) ? ', opened' : ''}`}>
          <Animated.View
            style={{
              transform: [{ translateY: isLifting ? -size * 0.12 : 0 }, { scale: isLifting ? 1.14 : 1 }],
              transitionProperty: ['transform'],
              transitionDuration: 320,
              transitionTimingFunction: CSS_EASE_OUT,
            }}
          >
            <Plate3D
              size={size}
              uri={s.rating!.photoUri}
              alt={`${s.rating!.dish ?? 'A plate'} from ${name}`}
              dish={dishFor(s.rating!.dish, place.motif)}
              seed={s.rating!.id}
              empty={eaten}
              tilt={isLifting ? 0 : 30}
              lift={isLifting ? 14 : 0}
            />
          </Animated.View>
        </Tap>
        {tag}
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: h * 0.1, left: space.lg }}>
        <LabelStrip text={`Your ${r.monthName} table`} bg={C.saffron} fg={C.ink} tilt={-4} size={Math.round(w * 0.085)} />
      </View>

      <View style={{ position: 'absolute', top: tableTop, left: 0, width: w, height: tableH }}>
        {around.slice(0, SEATS.length).map((s, k) => {
          const [fx, fy, fs] = SEATS[k];
          const size = w * fs;
          return plate(s, size, fx * w - size / 2, fy * tableH - size / 2, 60 * (k + 1));
        })}
        {center
          ? plate(
              center,
              big,
              w / 2 - big / 2,
              tableH / 2 - big / 2,
              0,
              <View pointerEvents="none" style={{ position: 'absolute', right: big * 0.02, top: big * 0.02 }}>
                <Sticker text="#1" bg={C.saffron} fg={C.ink} tilt={8} size={14} />
              </View>,
            )
          : null}
      </View>

      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: h * 0.06 }}>
        <Arch color={C.white} size={Math.round(w * 0.11)}>
          {up(count(r.ratings.length, 'plate'))}.{'\n'}
          {up(count(r.cuisines.length, 'cuisine'))}.
        </Arch>
        <View style={{ marginTop: space.md }}>
          <Mono color={C.white} size={13 * u}>
            {opened === 0 ? 'Tap a plate. Each one tells you something →' : opened === plated.length ? 'Clean plates. Swipe for your share card →' : `${opened} of ${plated.length} plates cleared · tap another →`}
          </Mono>
        </View>
      </View>
    </View>
  );
}

/** Plates are set down one after another. */
function drop(reduced: boolean, delay: number) {
  return {
    animationName: { from: { opacity: 0, transform: [{ translateY: reduced ? 0 : -14 }] }, to: { opacity: 1, transform: [{ translateY: 0 }] } },
    animationDuration: 320,
    animationDelay: delay,
    animationTimingFunction: CSS_EASE_OUT,
    animationFillMode: 'backwards',
  } as const;
}

// ── Your #1 plate ───────────────────────────────────────────────────────────

/** A white place card with an ink border and a rust offset shadow. */
function PlaceCard({ tilt, children, width }: { tilt: number; children: ReactNode; width: number }) {
  return (
    <View style={{ width, backgroundColor: C.white, borderWidth: 2, borderColor: C.ink, padding: 14, transform: [{ rotate: `${tilt}deg` }], boxShadow: `6px 6px 0 ${C.rust}` }}>{children}</View>
  );
}

function TopPlate({ r, w, h, u }: { r: Recap; w: number; h: number; u: number }) {
  const size = w * 0.74;
  const p = r.top.place;
  return (
    <View style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: h * 0.1, left: space.lg }}>
        <LabelStrip text="Your #1 plate" bg={C.ink} fg={C.saffron} tilt={3} size={Math.round(w * 0.09)} />
      </View>
      <View style={{ position: 'absolute', top: h * 0.2, left: w * 0.06 }}>
        <Plate3D size={size} uri={r.top.rating.photoUri} alt={`Your #1, from ${p.name}`} dish={dishFor(r.top.rating.dish, p.motif)} seed={r.top.rating.id} tilt={24} />
      </View>
      <View style={{ position: 'absolute', top: h * 0.2 + size * 0.68, right: w * 0.05 }}>
        <PlaceCard tilt={-5} width={w * 0.64}>
          <Mono bold size={11 * u}>RESERVED FOR #1</Mono>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 10, marginTop: 6 }}>
            <View style={{ flex: 1 }}>
              <Arch size={30 * u}>{up(p.name)}</Arch>
            </View>
            <Arch color={C.rust} size={44 * u}>{r.top.rating.score.toFixed(1)}</Arch>
          </View>
          <View style={{ marginTop: 6 }}>
            <Mono size={11 * u}>
              {p.cuisine} · {p.neighborhood}
            </Mono>
          </View>
        </PlaceCard>
      </View>
      {r.places > 1 ? (
        <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: h * 0.06 }}>
          <Say color={C.ink} u={u}>It beat the other {count(r.places - 1, 'spot')} you tried this month.</Say>
        </View>
      ) : null}
    </View>
  );
}

// ── Your menu ───────────────────────────────────────────────────────────────

function Menu({ r, u, h }: { r: Recap; u: number; h: number }) {
  // Up to five lines; the one-spot leftovers fold into "N MORE".
  const MAX = 5;
  const list = r.cuisines;
  const shown = list.length > MAX ? list.slice(0, MAX - 1) : list;
  const rest = list.length > MAX ? list.slice(MAX - 1) : [];
  const restAllOnes = rest.every((c) => c.count === 1);
  const top = list[0];
  const leader = { flex: 1, borderBottomWidth: 2, borderStyle: 'dotted', borderColor: C.ink, marginBottom: 6 * u, opacity: 0.5 } as const;

  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg, paddingTop: h * 0.11 }}>
      <View style={{ backgroundColor: C.white, padding: 20 * u, transform: [{ rotate: '-1.5deg' }], boxShadow: '0 12px 24px rgba(0,0,0,0.35)' }}>
        <T style={{ fontFamily: font.arabic, fontSize: 30 * u, lineHeight: 44 * u, color: C.rust, textAlign: 'center' }}>سفرة</T>
        <View style={{ alignItems: 'center' }}>
          <Mono bold size={12 * u}>ON YOUR MENU · {up(r.monthName)}</Mono>
        </View>
        <View style={{ height: 4, borderTopWidth: 1, borderBottomWidth: 1, borderColor: C.ink, marginVertical: 14 * u }} />
        {shown.map((c, k) => (
          <View key={c.name} style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: 12 * u }}>
            <Arch size={(k === 0 ? 28 : 22) * u}>{up(c.name)}</Arch>
            <View style={leader} />
            <Mono bold size={14 * u}>×{c.count}</Mono>
            {k === 0 && c.count >= 2 ? (
              <View pointerEvents="none" style={{ position: 'absolute', right: -8, top: -30 * u }}>
                <Sticker text={c.count === 2 ? 'ORDERED TWICE ↓' : `ORDERED ${c.count}× ↓`} bg={C.saffron} fg={C.ink} tilt={6} size={11 * u} />
              </View>
            ) : null}
          </View>
        ))}
        {rest.length > 0 ? (
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 6, marginBottom: 12 * u }}>
            <Arch size={22 * u}>{rest.length} MORE</Arch>
            <View style={leader} />
            <Mono bold size={14 * u}>{restAllOnes ? '×1 ea' : `×${rest.reduce((s, c) => s + c.count, 0)}`}</Mono>
          </View>
        ) : null}
        <View style={{ height: 1, backgroundColor: C.ink, marginVertical: 8 * u }} />
        <View style={{ alignItems: 'center', gap: 2 }}>
          <Mono size={11 * u}>
            {up(count(r.cuisines.length, 'cuisine'))} · {up(count(r.spend.visits, 'visit'))}
          </Mono>
          {/* Every Sufra spot is halal, so this only shows when the counts agree. */}
          {r.halal.spots === r.places ? (
            <Mono size={11 * u}>
              {r.halal.spots} OF {r.places} SPOTS HALAL{r.halal.certified ? ` (${r.halal.certified} CERTIFIED)` : ''}
            </Mono>
          ) : null}
        </View>
      </View>
      <View style={{ marginTop: 28 * u }}>
        <Say color={C.white} u={u}>
          {top.count >= 2
            ? `${top.name} is what you kept coming back to: ${top.count} of your ${r.places} spots.`
            : `No repeats: all ${r.places} spots were a different cuisine.`}
        </Say>
      </View>
    </View>
  );
}

// ── The tab ─────────────────────────────────────────────────────────────────

const TIER = { 1: '$', 2: '$$', 3: '$$$', unknown: 'PRICE N/A' } as const;

function TheTab({ r, u, h }: { r: Recap; u: number; h: number }) {
  const s = r.spend;
  const nextMonth = monthName(nextKey(r.month));
  const Row = ({ l, v, bold }: { l: string; v: string; bold?: boolean }) => (
    <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginTop: 4 * u }}>
      <Mono bold={bold} size={12 * u}>{l}</Mono>
      <View style={{ flexShrink: 1 }}>
        <Mono bold={bold} size={12 * u}>{v}</Mono>
      </View>
    </View>
  );
  const Dash = () => <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.ink, marginVertical: 10 * u, opacity: 0.6 }} />;
  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg + 6, paddingTop: h * 0.09 }}>
      <LabelStrip text="The tab" bg={C.rust} fg={C.white} tilt={-3} size={30 * u} />
      <View style={{ marginTop: 14 * u, transform: [{ rotate: '1.5deg' }] }}>
        <View style={{ backgroundColor: C.white, paddingHorizontal: 18 * u, paddingTop: 18 * u, paddingBottom: 6 * u }}>
          <View style={{ alignItems: 'center' }}>
            <Mono bold size={15 * u}>SUFRA</Mono>
            <Mono size={11 * u}>
              {up(r.monthName)} TAB · {up(count(s.visits, 'visit'))}
            </Mono>
          </View>
          <Dash />
          {s.lines.map((l) => (
            <Row key={String(l.tier)} l={`${TIER[l.tier]} SPOTS  ${l.count} × ${money(l.each)}`} v={money(l.subtotal)} />
          ))}
          {s.ordered > 0 ? <Row l="ORDERED IN SUFRA" v={'$' + s.ordered.toFixed(2)} /> : null}
          <Dash />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <Mono bold size={13 * u}>TOTAL*</Mono>
            <Arch color={C.rust} size={48 * u}>{money(s.total)}</Arch>
          </View>
          <Row l="PER VISIT" v={money(s.perVisit)} />
          <Row l="SPLURGES ($$$)" v={s.splurges ? String(s.splurges) : 'NONE'} />
          {r.cuisines[0] ? <Row l="REGULAR" v={up(r.cuisines[0].name)} /> : null}
          <Row l="#1 PLATE" v={up(r.top.place.name)} />
          <Dash />
          <Barcode seed={`${r.month}${s.total}`} u={u} />
          <View style={{ alignItems: 'center', marginTop: 8 * u, marginBottom: 6 * u }}>
            <Mono size={11 * u}>THANK YOU · SEE YOU IN {up(nextMonth)}</Mono>
          </View>
        </View>
        <Zigzag u={u} />
      </View>
      <View style={{ marginTop: 14 * u }}>
        <T style={{ fontFamily: font.body, fontSize: 12 * u, lineHeight: 17 * u, color: C.ink }}>
          *Estimated from each spot’s price range: about $12 for $, $22 for $$, $40 for $$${s.ordered > 0 ? ', plus Sufra orders at their real total' : ''}.
        </T>
      </View>
    </View>
  );
}

function nextKey(key: string) {
  const [y, m] = key.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
}

/** Decorative barcode; the bars come from the month and total so it's stable. */
function Barcode({ seed, u }: { seed: string; u: number }) {
  let x = 7;
  for (const ch of seed) x = (x * 31 + ch.charCodeAt(0)) % 9973;
  const bars = Array.from({ length: 38 }, (_, k) => {
    x = (x * 17 + k * 13) % 9973;
    return 1 + (x % 3);
  });
  return (
    <View style={{ flexDirection: 'row', justifyContent: 'center', alignItems: 'stretch', height: 38 * u, gap: 2 }}>
      {bars.map((b, k) => (
        <View key={k} style={{ width: b * u * 1.2, backgroundColor: C.ink }} />
      ))}
    </View>
  );
}

/** The torn bottom edge of the receipt. */
function Zigzag({ u }: { u: number }) {
  const W = 400;
  const tooth = 14;
  const hgt = 10;
  let d = `M0 0 L${W} 0 `;
  for (let x = W; x > 0; x -= tooth) d += `L${x - tooth / 2} ${hgt} L${x - tooth} 0 `;
  return (
    <Svg width="100%" height={hgt * u} viewBox={`0 0 ${W} ${hgt}`} preserveAspectRatio="none">
      <Path d={d + 'Z'} fill={C.white} />
    </Svg>
  );
}

// ── Your seat ───────────────────────────────────────────────────────────────

function YourSeat({ r, u, h }: { r: Recap; u: number; h: number }) {
  const mine = r.avg;
  const theirs = r.othersAvg;
  const diff = theirs == null ? 0 : mine - theirs;
  const verdict = theirs == null ? undefined : Math.abs(diff) < 0.1 ? 'RIGHT IN LINE WITH EVERYONE' : diff < 0 ? 'TOUGHER CRITIC THAN MOST' : 'EASIER TO PLEASE';
  const Bar = ({ label, v, fill }: { label: string; v: number; fill: string }) => (
    <View style={{ marginTop: 10 * u }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <Mono bold color={C.white} size={12 * u}>{label}</Mono>
        <Mono bold color={C.white} size={12 * u}>{v.toFixed(1)}</Mono>
      </View>
      <View style={{ height: 14 * u, backgroundColor: C.plateOnRust, marginTop: 4 }}>
        <View style={{ width: `${(v / 5) * 100}%`, height: '100%', backgroundColor: fill }} />
      </View>
    </View>
  );
  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg + 4, paddingTop: h * 0.11 }}>
      <View style={{ backgroundColor: C.white, padding: 20 * u, paddingTop: 14 * u, transform: [{ rotate: '-3deg' }], boxShadow: '0 10px 22px rgba(0,0,0,0.35)' }}>
        <Mono bold size={11 * u}>YOUR SEAT · {up(r.monthName)}</Mono>
        <View style={{ borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: C.ink, opacity: 0.4, marginVertical: 12 * u, marginHorizontal: -20 * u }} />
        <Arch color={C.rust} size={56 * u}>{up(r.persona.name)}</Arch>
        <View style={{ marginTop: 8 * u }}>
          <T style={{ fontFamily: font.body, fontSize: 14 * u, lineHeight: 20 * u, color: C.ink }}>{r.persona.line}</T>
        </View>
      </View>

      {verdict && theirs != null ? (
        <View style={{ marginTop: 30 * u }}>
          <Arch color={C.white} size={28 * u}>{verdict}</Arch>
          <Bar label="YOUR AVERAGE" v={mine} fill={C.saffron} />
          <Bar label="EVERYONE, SAME SPOTS" v={theirs} fill={C.white} />
        </View>
      ) : null}

      {r.seat ? (
        <View style={{ marginTop: 28 * u, alignSelf: 'flex-end', backgroundColor: C.white, padding: 12 * u, transform: [{ rotate: '4deg' }], boxShadow: '0 6px 14px rgba(0,0,0,0.3)' }}>
          <Mono bold size={11 * u}>SEATED NEXT TO YOU</Mono>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 8 * u }}>
            <View style={{ flexDirection: 'row' }}>
              <Avatar user={r.me} size={36 * u} />
              <View style={{ marginLeft: -10 }}>
                <Avatar user={r.seat.user} size={36 * u} />
              </View>
            </View>
            <T style={{ fontFamily: font.semibold, fontSize: 14 * u, color: C.ink }}>
              {r.seat.user.name.split(' ')[0]} · {r.seat.match}% taste match
            </T>
          </View>
        </View>
      ) : null}
    </View>
  );
}

// ── One meal ────────────────────────────────────────────────────────────────

function Meal({ r, rating, w, h, u }: { r: Recap; rating: Rating; n: number; total: number; bg: string; w: number; h: number; u: number }) {
  const { restaurant } = useStore();
  const p = restaurant(rating.restaurantId);
  const facts = r.plates[rating.id];
  const size = w * 0.8;
  const plateTop = h * 0.175;
  const date = new Date(rating.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  const hasPlate = !!rating.photoUri || !!dishFor(rating.dish, p.motif);
  const cardTop = hasPlate ? plateTop + size * 0.74 : h * 0.24;
  return (
    <View style={{ flex: 1 }}>
      {hasPlate ? (
        <View style={{ position: 'absolute', top: plateTop, left: (w - size) / 2 }}>
          <Plate3D size={size} uri={rating.photoUri} alt={`${rating.dish ?? 'A plate'} from ${p.name}`} dish={dishFor(rating.dish, p.motif)} seed={rating.id} />
        </View>
      ) : null}
      <View style={{ position: 'absolute', top: h * 0.085, left: w * 0.045, right: w * 0.045 }}>
        <View style={{ backgroundColor: C.saffron, paddingHorizontal: 18 * u, paddingTop: 10 * u, paddingBottom: 6 * u, transform: [{ rotate: '-3deg' }], boxShadow: '0 3px 0 rgba(0,0,0,0.18)' }}>
          <T numberOfLines={1} adjustsFontSizeToFit style={{ fontFamily: font.archivo, fontSize: 33 * u, lineHeight: 37 * u, color: C.ink }}>A MEAL TO REMEMBER</T>
        </View>
      </View>
      <View style={{ position: 'absolute', top: cardTop, left: w * 0.06, width: w * 0.88 }}>
        <View style={{ backgroundColor: C.paper, borderWidth: 1.5, borderColor: C.ink, paddingHorizontal: 20 * u, paddingTop: 18 * u, paddingBottom: 16 * u, transform: [{ rotate: '-2deg' }], boxShadow: '5px 5px 0 rgba(25,25,23,0.35)' }}>
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, paddingRight: 14 * u }}>
              <Arch size={36 * u}>{up(p.name)}</Arch>
            </View>
            <View style={{ width: 1, alignSelf: 'stretch', backgroundColor: C.ink, opacity: 0.6, marginBottom: 6 * u }} />
            <View style={{ paddingLeft: 16 * u, alignItems: 'center' }}>
              <Arch size={54 * u} color={C.rust}>{rating.score.toFixed(1)}</Arch>
              <Mono size={11 * u}>YOUR RATING</Mono>
            </View>
          </View>
          <View style={{ marginTop: 12 * u }}>
            <Mono size={14 * u}>
              {p.cuisine} · {p.neighborhood}
            </Mono>
            <Mono size={14 * u}>
              {date}
              {rating.dish ? ` · Ordered ${rating.dish.toLowerCase()}` : ''}
            </Mono>
          </View>
          {facts?.rank ? (
            <View style={{ alignSelf: 'flex-start', marginTop: 12 * u, backgroundColor: C.saffron, paddingHorizontal: 12 * u, paddingVertical: 5 * u, transform: [{ rotate: '-2deg' }] }}>
              <T style={{ fontFamily: font.monoBold, fontSize: 15 * u, lineHeight: 20 * u, color: C.ink }}>{`#${facts.rank.rank} OF YOUR ${facts.rank.total} SPOTS`}</T>
            </View>
          ) : null}
        </View>
      </View>
      {rating.review ? (
        <View style={{ position: 'absolute', left: space.xl, right: space.xl, bottom: h * 0.035 }}>
          <T style={{ fontFamily: font.quote, fontSize: 28 * u, lineHeight: 34 * u, color: C.white, textAlign: 'center' }}>“{rating.review}”</T>
          <T style={{ fontFamily: font.mono, fontSize: 13 * u, letterSpacing: 1.5, color: C.white, marginTop: 10 * u, opacity: 0.85 }}>FROM YOUR REVIEW</T>
        </View>
      ) : null}
    </View>
  );
}

// ── Share card ──────────────────────────────────────────────────────────────

function ShareCard({ r, u, h, onAgain }: { r: Recap; u: number; h: number; onAgain: () => void }) {
  const [note, setNote] = useState<string>();
  const [y, m] = r.month.split('-').map(Number);
  const monYear = up(new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short' })) + ' ' + y;
  const share = async () => {
    try {
      await Share.share({
        message: [
          `My ${r.monthName} on Sufra`,
          `Ranked ${r.ratings.length} · ${r.cuisines.length} cuisines · about ${money(r.spend.total)} on food (est.)`,
          `#1: ${r.top.place.name} (${r.top.rating.score.toFixed(1)})`,
          `I was ${r.persona.name}.`,
        ].join('\n'),
      });
    } catch {
      setNote('Sharing isn’t available here. Screenshot this card instead.');
    }
  };
  const Stat = ({ l, v, rust }: { l: string; v: string; rust?: boolean }) => (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderBottomWidth: 1, borderColor: 'rgba(23,22,21,0.15)', paddingVertical: 2 * u }}>
      <Mono bold size={11 * u}>{l}</Mono>
      <Arch color={rust ? C.rust : C.ink} size={36 * u}>{v}</Arch>
    </View>
  );
  return (
    <View style={{ flex: 1, paddingHorizontal: space.lg + 8, paddingTop: h * 0.09 }}>
      <View>
        <View style={{ position: 'absolute', top: 18 * u, left: 10 * u, right: -4 * u, bottom: -10 * u, backgroundColor: C.rust, transform: [{ rotate: '7deg' }] }} />
        <View style={{ backgroundColor: C.white, padding: 18 * u, paddingTop: 16 * u, transform: [{ rotate: '-2deg' }], boxShadow: '0 10px 22px rgba(0,0,0,0.25)', overflow: 'hidden' }}>
          <View style={{ marginLeft: -30 * u, alignSelf: 'flex-start', backgroundColor: C.ink, paddingLeft: 30 * u, paddingRight: 12 * u, paddingTop: 5, paddingBottom: 3 }}>
            <Arch color={C.saffron} size={26 * u}>MY {up(r.monthName)}</Arch>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 14 * u }}>
            <View>
              <Avatar user={r.me} size={64 * u} />
              <View style={{ position: 'absolute', right: -26 * u, bottom: -8 * u }}>
                <Sticker text={`${r.ratings.length} PLATES`} bg={C.saffron} fg={C.ink} tilt={-8} size={10 * u} />
              </View>
            </View>
            <Svg width={70 * u} height={36 * u} viewBox="0 0 70 36" style={{ marginLeft: 26 * u }}>
              <Path d="M4 30 C 20 6, 40 4, 60 16" stroke={C.ink} strokeWidth={2} fill="none" strokeLinecap="round" />
              <Path d="M52 10 L61 16 L51 21" stroke={C.ink} strokeWidth={2} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </Svg>
            <Mono bold size={13 * u}>@{r.me.handle}</Mono>
          </View>
          <View style={{ marginTop: 12 * u }}>
            <Stat l="RANKED" v={String(r.ratings.length)} />
            <Stat l="CUISINES" v={String(r.cuisines.length)} />
            <Stat l="THE TAB (EST.)" v={money(r.spend.total)} rust />
          </View>
          <View style={{ marginTop: 10 * u, gap: 4 }}>
            <Mono size={11 * u}>
              MY #1 <T style={{ fontFamily: font.monoBold }}>{up(r.top.place.name)}</T>
            </Mono>
            <Mono size={11 * u}>
              MY TYPE <T style={{ fontFamily: font.monoBold }}>{up(r.persona.name)}</T>
            </Mono>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', marginTop: 14 * u }}>
            <T style={{ fontFamily: font.extrabold, fontSize: 22 * u, letterSpacing: -0.5, color: C.rust }}>sufra</T>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, borderWidth: 1.5, borderStyle: 'dashed', borderColor: C.rust, paddingHorizontal: 8, paddingVertical: 2, transform: [{ rotate: '-6deg' }] }}>
              <T style={{ fontFamily: font.arabic, fontSize: 13 * u, color: C.rust }}>سفرة</T>
              <T style={{ fontFamily: font.monoBold, fontSize: 11 * u, color: C.rust }}>· {monYear}</T>
            </View>
          </View>
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: space.md, marginTop: 34 * u }}>
        <Tap haptic onPress={share} style={{ flex: 1, height: 48, borderRadius: 10, backgroundColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: font.extrabold, fontSize: 15, color: C.white }}>Share to story</T>
        </Tap>
        <Tap onPress={onAgain} style={{ flex: 1, height: 48, borderRadius: 10, borderWidth: 2, borderColor: C.ink, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: font.extrabold, fontSize: 15, color: C.ink }}>Watch again</T>
        </Tap>
      </View>
      {note ? (
        <View style={{ marginTop: space.md }}>
          <T style={{ fontFamily: font.body, fontSize: 13, color: C.ink, textAlign: 'center' }}>{note}</T>
        </View>
      ) : null}
    </View>
  );
}
