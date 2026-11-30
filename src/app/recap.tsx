// Monthly recap, "<Month>'s Plates", told as "The Table": every slide is an object from a
// meal. Tap the right side for next, the left side for back, or swipe.
//
// Each slide is drawn on a 9:16 canvas so it can be exported as a 1080×1920 story image.
// Only real numbers from the person's own ratings are shown; a slide without data is skipped.
import { router } from 'expo-router';
import { useMemo, useState, type ReactNode } from 'react';
import { PanResponder, Pressable, View, useWindowDimensions } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '../components/Icon';
import { Photo, T, Tap } from '../components/ui';
import type { Recap } from '../data/recap';
import { useMyRecap } from '../data/useRecap';
import { useAppWidth } from '../layout';
import { CSS_EASE_OUT } from '../motion';
import { color, font, space } from '../theme';

// The Table palette. Only these.
export const TABLE = {
  rust: '#7A2E1D',
  saffron: '#F2B33D',
  ink: '#171615',
  white: '#FFFFFF',
  photo: '#EAE7E4',
  plateOnRust: '#5E2416',
} as const;

/** The six slides, in order. Slides without data are dropped, so the bar can show fewer. */
type SlideKey = 'table' | 'top' | 'menu' | 'tab' | 'seat' | 'share';
type Slide = { key: SlideKey; bg: string; render: (r: Recap, w: number, h: number, reduced: boolean) => ReactNode };

// Built so far. The rest of the story is added slide by slide.
const SLIDES: Slide[] = [{ key: 'table', bg: TABLE.rust, render: (r, w, h, rd) => <YourTable r={r} w={w} h={h} reduced={rd} /> }];

export default function RecapScreen() {
  const recap = useMyRecap();
  const insets = useSafeAreaInsets();
  const reduced = useReducedMotion();
  const appW = useAppWidth();
  const { height: winH } = useWindowDimensions();
  const [i, setI] = useState(0);

  const slides = useMemo(() => (recap ? SLIDES.filter((s) => hasData(s.key, recap)) : []), [recap]);
  const n = slides.length;
  const next = () => setI((x) => Math.min(x + 1, n - 1));
  const back = () => setI((x) => Math.max(x - 1, 0));

  const swipe = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, s) => Math.abs(s.dx) > 14 && Math.abs(s.dx) > Math.abs(s.dy),
        onPanResponderRelease: (_, s) => {
          if (s.dx < -40) setI((x) => Math.min(x + 1, n - 1));
          else if (s.dx > 40) setI((x) => Math.max(x - 1, 0));
        },
      }),
    [n],
  );

  if (!recap || n === 0) {
    return (
      <View style={{ flex: 1, backgroundColor: TABLE.rust, alignItems: 'center', justifyContent: 'center', padding: space.xxl }}>
        <T style={{ fontFamily: font.archivo, fontSize: 40, lineHeight: 42, color: TABLE.white, textAlign: 'center', textTransform: 'uppercase' }}>Your table is still empty</T>
        <T style={{ fontFamily: font.body, fontSize: 15, lineHeight: 21, textAlign: 'center', marginTop: space.md, color: TABLE.white }}>
          Rank two or more places this month and we’ll set your table.
        </T>
        <Tap onPress={() => router.back()} style={{ marginTop: space.xl }}>
          <T style={{ fontFamily: font.monoBold, fontSize: 14, color: TABLE.saffron }}>CLOSE</T>
        </Tap>
      </View>
    );
  }

  const slide = slides[Math.min(i, n - 1)];
  const SEGMENTS = 6;
  const barH = insets.top + 10 + 3 + 4;
  // The 9:16 canvas: as wide as the app, unless the screen is too short for that.
  const availH = winH - barH - insets.bottom;
  const w = Math.min(appW, (availH * 9) / 16);
  const h = (w * 16) / 9;

  return (
    <View style={{ flex: 1, backgroundColor: slide.bg }} {...swipe.panHandlers}>
      <View style={{ paddingTop: insets.top + 10, paddingHorizontal: space.lg, flexDirection: 'row', gap: 4 }}>
        {Array.from({ length: SEGMENTS }, (_, k) => {
          // Segments map to the six slides; ones skipped for missing data stay hidden.
          if (k >= n) return null;
          return <View key={k} style={{ flex: 1, height: 3, borderRadius: 2, backgroundColor: k <= i ? TABLE.white : 'rgba(255,255,255,0.35)' }} />;
        })}
      </View>
      <View style={{ flex: 1, alignItems: 'center', paddingTop: 4 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Next slide"
          onPress={(e) => (e.nativeEvent.locationX < w / 3 ? back() : next())}
          style={{ width: w, height: h, backgroundColor: slide.bg, overflow: 'hidden' }}
        >
          <Animated.View key={slide.key} style={[{ flex: 1 }, enter(reduced)]}>
            {slide.render(recap, w, h, reduced)}
          </Animated.View>
        </Pressable>
        {/* "sufra" sits inside the canvas (it's part of the exported image); the X does not. */}
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 4 + 14, width: w, paddingHorizontal: space.lg, flexDirection: 'row', alignItems: 'center' }}>
          <T style={{ flex: 1, fontFamily: font.extrabold, fontSize: 22, letterSpacing: -0.5, color: TABLE.white }}>sufra</T>
          <Tap onPress={() => router.back()} accessibilityLabel="Close recap" hitSlop={12}>
            <Icon name="close" size={24} color={TABLE.white} />
          </Tap>
        </View>
      </View>
    </View>
  );
}

function hasData(key: SlideKey, r: Recap) {
  switch (key) {
    case 'table':
      return r.ratings.length > 0;
    default:
      return true;
  }
}

function enter(reduced: boolean) {
  return {
    animationName: { from: { opacity: 0, transform: [{ scale: reduced ? 1 : 0.98 }] }, to: { opacity: 1, transform: [{ scale: 1 }] } },
    animationDuration: 260,
    animationTimingFunction: CSS_EASE_OUT,
    animationFillMode: 'backwards',
  } as const;
}

// ── Shared pieces ───────────────────────────────────────────────────────────

/** A tilted strip of paper with a label in Archivo, like tape on a scrapbook page. */
export function LabelStrip({ text, bg, fg, tilt, size = 30 }: { text: string; bg: string; fg: string; tilt: number; size?: number }) {
  return (
    <View style={{ alignSelf: 'flex-start', backgroundColor: bg, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 4, transform: [{ rotate: `${tilt}deg` }], boxShadow: '0 3px 0 rgba(0,0,0,0.18)' }}>
      <T style={{ fontFamily: font.archivo, fontSize: size, lineHeight: size * 1.05, color: fg, textTransform: 'uppercase' }}>{text}</T>
    </View>
  );
}

/** A round plate: the meal photo (or the plain placeholder) inside a thick white rim. */
function Plate({ uri, size, alt }: { uri?: string; size: number; alt: string }) {
  const rim = Math.max(5, Math.round(size * 0.07));
  return (
    <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: TABLE.white, padding: rim, boxShadow: '0 10px 22px rgba(0,0,0,0.35)' }}>
      <View style={{ flex: 1, borderRadius: size / 2, overflow: 'hidden', backgroundColor: TABLE.photo }}>
        {uri ? <Photo uri={uri} width={size - rim * 2} height={size - rim * 2} alt={alt} /> : null}
      </View>
    </View>
  );
}

function Sticker({ text, bg, fg, tilt }: { text: string; bg: string; fg: string; tilt: number }) {
  return (
    <View style={{ backgroundColor: bg, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4, transform: [{ rotate: `${tilt}deg` }], boxShadow: '0 2px 4px rgba(0,0,0,0.25)' }}>
      <T style={{ fontFamily: font.monoBold, fontSize: 13, color: fg }}>{text}</T>
    </View>
  );
}

// ── 1. Your table ───────────────────────────────────────────────────────────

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

function YourTable({ r, w, h, reduced }: { r: Recap; w: number; h: number; reduced: boolean }) {
  const top = r.top.rating;
  const others = r.ratings.filter((x) => x.id !== top.id).slice(0, SEATS.length);
  const tableTop = h * 0.2;
  const tableH = h * 0.56;
  const big = w * 0.46;

  return (
    <View style={{ flex: 1 }}>
      <View style={{ position: 'absolute', top: h * 0.1, left: space.lg }}>
        <LabelStrip text={`Your ${r.monthName} table`} bg={TABLE.saffron} fg={TABLE.ink} tilt={-4} size={Math.round(w * 0.085)} />
      </View>

      <View style={{ position: 'absolute', top: tableTop, left: 0, width: w, height: tableH }}>
        {others.map((rt, k) => {
          const [fx, fy, fs] = SEATS[k];
          const s = w * fs;
          const place = r.ratings.find((x) => x.id === rt.id);
          return (
            <Animated.View key={rt.id} style={[{ position: 'absolute', left: fx * w - s / 2, top: fy * tableH - s / 2 }, drop(reduced, 60 * (k + 1))]}>
              <Plate uri={place?.photoUri} size={s} alt={rt.dish ?? 'A plate from this month'} />
            </Animated.View>
          );
        })}
        <Animated.View style={[{ position: 'absolute', left: w / 2 - big / 2, top: tableH / 2 - big / 2 }, drop(reduced, 0)]}>
          <Plate uri={top.photoUri} size={big} alt={`${r.top.place.name}, your #1`} />
          <View style={{ position: 'absolute', right: big * 0.02, top: big * 0.04 }}>
            <Sticker text="#1" bg={TABLE.saffron} fg={TABLE.ink} tilt={8} />
          </View>
        </Animated.View>
      </View>

      <View style={{ position: 'absolute', left: space.lg, right: space.lg, bottom: h * 0.07 }}>
        <T style={{ fontFamily: font.archivo, fontSize: Math.round(w * 0.11), lineHeight: Math.round(w * 0.11), color: TABLE.white, textTransform: 'uppercase' }}>
          {count(r.ratings.length, 'plate')}.{'\n'}{count(r.cuisines.length, 'cuisine')}.
        </T>
        <T style={{ fontFamily: font.mono, fontSize: 13, color: TABLE.white, marginTop: space.md, opacity: 0.9 }}>Tap to see what was on your table →</T>
      </View>
    </View>
  );
}

const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`;

/** Plates are set down one after another. */
function drop(reduced: boolean, delay: number) {
  return {
    animationName: { from: { opacity: 0, transform: [{ translateY: reduced ? 0 : -14 }, { scale: reduced ? 1 : 1.06 }] }, to: { opacity: 1, transform: [{ translateY: 0 }, { scale: 1 }] } },
    animationDuration: 320,
    animationDelay: delay,
    animationTimingFunction: CSS_EASE_OUT,
    animationFillMode: 'backwards',
  } as const;
}
