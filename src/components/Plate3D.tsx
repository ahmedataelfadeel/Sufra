// A dinner plate drawn with light and depth: a glazed rim lit from the top left, a bevel
// into the well, the meal photo with a soft inner shadow, and a shadow cast on the table.
// `tilt` lays the plate back as if seen across a table; 0 is straight down from above.
import { View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Circle, Defs, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import { CSS_EASE_OUT } from '../motion';
import { Image } from 'expo-image';

import type { DishPhoto } from '../data/dishPhotos';
import { Photo } from './ui';

const GLAZE = '#F6F2EC';

/**
 * `uri` is the user's own photo of the meal; `photo` is a real photo of the dish to use when
 * they haven't taken one. `empty` clears the plate: the food goes, a faint wipe of sauce is
 * left, and the fork and knife are laid across it.
 */
export function Plate3D({
  size,
  uri,
  alt,
  tilt = 0,
  lift = 0,
  photo,
  seed = '',
  empty = false,
}: {
  size: number;
  uri?: string;
  alt: string;
  tilt?: number;
  lift?: number;
  photo?: DishPhoto;
  seed?: string;
  empty?: boolean;
}) {
  const r = size / 2;
  const well = r * 0.74;
  const id = `p${Math.round(size)}`;
  return (
    <View style={{ width: size, height: size }}>
      {/* Cast shadow, flattened onto the table and pushed down-right; it spreads as the plate lifts. */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          left: size * 0.06 + lift * 0.3,
          top: size * 0.14 + lift,
          width: size * 0.94,
          height: size * 0.94,
          borderRadius: size,
          backgroundColor: 'rgba(0,0,0,0.32)',
          transform: [{ scaleY: 1 - tilt / 140 }],
          boxShadow: `0 0 ${12 + lift}px ${6 + lift / 2}px rgba(0,0,0,0.3)`,
          opacity: 0.85 - lift / 60,
        }}
      />
      <View style={{ width: size, height: size, transform: [{ perspective: size * 2.4 }, { rotateX: `${tilt}deg` }] }}>
        {/* The plate's side: a darker disc just below it, so the plate has thickness when tilted. */}
        <View style={{ position: 'absolute', left: size * 0.01, top: size * 0.035, width: size * 0.98, height: size * 0.98, borderRadius: size, backgroundColor: '#B9AFA4' }} />
        <Svg width={size} height={size} style={{ position: 'absolute' }}>
          <Defs>
            <RadialGradient id={`${id}rim`} cx="38%" cy="32%" r="75%">
              <Stop offset="0" stopColor="#FFFFFF" />
              <Stop offset="0.65" stopColor="#F7F5F2" />
              <Stop offset="1" stopColor="#D9D3CC" />
            </RadialGradient>
            <LinearGradient id={`${id}bevel`} x1="0.2" y1="0" x2="0.8" y2="1">
              <Stop offset="0" stopColor="#C9C1B8" />
              <Stop offset="1" stopColor="#FFFFFF" />
            </LinearGradient>
          </Defs>
          {/* The plate's edge, a hair darker so the rim reads as raised. */}
          <Circle cx={r} cy={r} r={r} fill="#CFC8C0" />
          <Circle cx={r} cy={r} r={r - 1.5} fill={`url(#${id}rim)`} />
          {/* Bevel down into the well: shadowed at the top left, lit at the bottom right. */}
          <Circle cx={r} cy={r} r={well + r * 0.05} fill={`url(#${id}bevel)`} />
          <Circle cx={r} cy={r} r={well} fill={GLAZE} />
        </Svg>
        <View style={{ position: 'absolute', left: r - well, top: r - well, width: well * 2, height: well * 2, borderRadius: well, overflow: 'hidden', backgroundColor: GLAZE }}>
          {uri || photo ? (
            // What's left: the meal's own colours, blurred and faded to a wipe of sauce.
            <Animated.View style={[{ position: 'absolute', left: well * 0.2, top: well * 0.3 }, fade(empty)]}>
              <Image source={uri ? { uri } : photo!.src} blurRadius={well / 5} style={{ width: well * 1.4, height: well * 1.2, borderRadius: well, opacity: 0.16 }} contentFit="cover" />
            </Animated.View>
          ) : null}
          <Animated.View style={[{ position: 'absolute', width: well * 2, height: well * 2 }, fade(!empty, empty ? 0.86 : 1)]} accessibilityLabel={alt}>
            {uri || photo ? <Food uri={uri} photo={photo} seed={seed} well={well} id={id} alt={alt} /> : null}
          </Animated.View>
        </View>
        <Svg width={size} height={size} style={{ position: 'absolute' }} pointerEvents="none">
          <Defs>
            <RadialGradient id={`${id}inner`} cx="50%" cy="50%" r="50%">
              <Stop offset="0.72" stopColor="#000000" stopOpacity="0" />
              <Stop offset="1" stopColor="#000000" stopOpacity="0.28" />
            </RadialGradient>
          </Defs>
          {/* Inner shadow where the food meets the plate. */}
          <Circle cx={r} cy={r} r={well} fill={`url(#${id}inner)`} />
          {/* Glaze highlight on the rim. */}
          <Path
            d={arc(r, r, r * 0.88, 200, 290)}
            stroke="#FFFFFF"
            strokeOpacity={0.95}
            strokeWidth={Math.max(2, size * 0.025)}
            strokeLinecap="round"
            fill="none"
          />
        </Svg>
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0 }, fade(empty)]}>
          <Cutlery size={size} />
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * The meal, plated: a mound of food a little smaller than the well so glaze shows around it,
 * its edge feathered into the plate, lit from the top left so it reads as a heap rather than
 * a flat print, and sitting in its own soft shadow.
 */
function Food({ uri, photo, seed, well, id, alt }: { uri?: string; photo?: DishPhoto; seed: string; well: number; id: string; alt: string }) {
  const fr = well * 0.92;
  const t = turn(seed);
  const at = { position: 'absolute', left: well - fr, top: well - fr * 1.03, width: fr * 2, height: fr * 2, borderRadius: fr } as const;
  return (
    <>
      {/* Contact shadow, pushed down and right, away from the light. */}
      <View style={{ ...at, left: at.left + fr * 0.03, top: at.top + fr * 0.05, width: fr * 1.94, height: fr * 1.94, boxShadow: `${fr * 0.05}px ${fr * 0.09}px ${fr * 0.1}px rgba(60,35,15,0.45)` }} />
      <View style={{ ...at, overflow: 'hidden' }}>
        {uri ? (
          <Photo uri={uri} width={fr * 2} height={fr * 2} alt={alt} />
        ) : photo ? (
          // Zoomed into the food, past the plate it was photographed on, and turned per meal so
          // two plates of the same dish don't look identical.
          <View style={{ width: fr * 2, height: fr * 2, transform: [{ rotate: t.rotate }, { scaleX: 1.5 * t.flip }, { scaleY: 1.5 }] }}>
            <Image source={photo.src} accessibilityLabel={alt} style={{ width: fr * 2, height: fr * 2 }} contentFit="cover" />
          </View>
        ) : null}
      </View>
      <Svg width={fr * 2} height={fr * 2} style={{ position: 'absolute', left: at.left, top: at.top }} pointerEvents="none">
        <Defs>
          {/* Light on the top of the heap. */}
          <RadialGradient id={`${id}hi`} cx="36%" cy="28%" r="55%">
            <Stop offset="0" stopColor="#FFF8EC" stopOpacity="0.38" />
            <Stop offset="1" stopColor="#FFF8EC" stopOpacity="0" />
          </RadialGradient>
          {/* Its sides falling away into shade, deeper at the bottom right. */}
          <RadialGradient id={`${id}lo`} cx="42%" cy="38%" r="62%">
            <Stop offset="0.55" stopColor="#1A0E05" stopOpacity="0" />
            <Stop offset="1" stopColor="#1A0E05" stopOpacity="0.42" />
          </RadialGradient>
          {/* A soft, uneven edge where the food meets the plate. */}
          <RadialGradient id={`${id}edge`} cx="50%" cy="50%" r="50%">
            <Stop offset="0.9" stopColor={GLAZE} stopOpacity="0" />
            <Stop offset="1" stopColor={GLAZE} stopOpacity="0.55" />
          </RadialGradient>
        </Defs>
        <Circle cx={fr} cy={fr} r={fr} fill={`url(#${id}lo)`} />
        <Circle cx={fr} cy={fr} r={fr} fill={`url(#${id}hi)`} />
        <Circle cx={fr} cy={fr} r={fr} fill={`url(#${id}edge)`} />
      </Svg>
    </>
  );
}

/** A fixed turn and flip per meal, from its id. */
function turn(seed: string) {
  let h = 2166136261;
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619) >>> 0;
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b) >>> 0;
  h = Math.imul(h ^ (h >>> 13), 0x45d9f3b) >>> 0;
  h = (h ^ (h >>> 16)) >>> 0;
  return { rotate: `${h % 360}deg`, flip: (h >>> 11) & 1 ? -1 : 1 };
}

function fade(on: boolean, scale = 1) {
  return {
    opacity: on ? 1 : 0,
    transform: [{ scale }],
    transitionProperty: ['opacity', 'transform'],
    transitionDuration: 300,
    transitionTimingFunction: CSS_EASE_OUT,
  } as const;
}

/** Fork and knife laid side by side across the plate at twenty past four: finished. */
function Cutlery({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="steelK" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#9EA3A8" />
          <Stop offset="0.45" stopColor="#F4F5F6" />
          <Stop offset="1" stopColor="#80868C" />
        </LinearGradient>
      </Defs>
      <G rotation={-50} origin="50, 50">
        {/* Shadows on the plate. */}
        <Rect x={44.6} y={14} width={3.4} height={74} rx={1.7} fill="#000000" opacity={0.16} />
        <Rect x={54.6} y={14} width={3.4} height={74} rx={1.7} fill="#000000" opacity={0.16} />
        {/* Knife. */}
        <Path d="M42 12 Q 46 12 46 20 L 46 54 L 42 54 Z" fill="url(#steelK)" />
        <Rect x={41.6} y={54} width={4.2} height={34} rx={2.1} fill="url(#steelK)" />
        {/* Fork. */}
        {[0, 1, 2, 3].map((k) => (
          <Rect key={k} x={50.6 + k * 1.3} y={12} width={0.8} height={12} rx={0.4} fill="url(#steelK)" />
        ))}
        <Path d="M50.4 23 L 55.6 23 Q 55.6 30 54 33 L 52 33 Q 50.4 30 50.4 23 Z" fill="url(#steelK)" />
        <Rect x={51.8} y={33} width={2.4} height={22} rx={1.2} fill="url(#steelK)" />
        <Rect x={51.2} y={55} width={3.6} height={33} rx={1.8} fill="url(#steelK)" />
      </G>
    </Svg>
  );
}

function arc(cx: number, cy: number, rad: number, fromDeg: number, toDeg: number) {
  const p = (d: number) => {
    const a = (d * Math.PI) / 180;
    return `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;
  };
  return `M ${p(fromDeg)} A ${rad} ${rad} 0 0 1 ${p(toDeg)}`;
}
