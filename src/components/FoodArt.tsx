// Drawn food for a plate's well, shown when a meal has no photo of its own. It's an
// illustration of the dish that was ordered (or the spot's kind of food), never a stock photo.
// Everything is drawn top-down in a 100×100 box and clipped to the well by the plate.
//
// `Leftovers` is the same well after the meal: a sauce smear, crumbs and a few stray grains.
import { useId, useMemo, type ReactNode } from 'react';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { Restaurant } from '../data/types';

export type Dish = 'kebab' | 'rice' | 'taco' | 'flatbread' | 'burger' | 'fried' | 'sweet' | 'noodle' | 'dumpling';

/** Pick the drawing from what was ordered, falling back to the kind of spot. */
export function dishFor(dish: string | undefined, motif: Restaurant['motif'] | undefined): Dish {
  const d = (dish ?? '').toLowerCase();
  if (/kebab|kabob|koobideh|kofta|shish|tikka|skewer|grill|shawarma/.test(d)) return 'kebab';
  if (/biryani|rice|pulao|mandi|kabsa|maqluba/.test(d)) return 'rice';
  if (/taco|quesa|birria|burrito/.test(d)) return 'taco';
  if (/musakhan|hummus|manakish|naan|pita|flatbread|pizza|falafel/.test(d)) return 'flatbread';
  if (/burger|smash/.test(d)) return 'burger';
  if (/chicken|wings|tenders|fried/.test(d)) return 'fried';
  if (/kunafa|knafeh|baklava|cake|dessert|sweet/.test(d)) return 'sweet';
  if (/noodle|ramen|lo mein|pasta|laghman/.test(d)) return 'noodle';
  if (/dumpling|momo|manti|gyoza|bao/.test(d)) return 'dumpling';
  switch (motif) {
    case 'grill':
      return 'kebab';
    case 'taco':
      return 'taco';
    case 'flatbread':
      return 'flatbread';
    case 'burger':
      return 'burger';
    case 'chicken':
      return 'fried';
    case 'sweet':
      return 'sweet';
    case 'noodle':
      return 'noodle';
    default:
      return 'rice';
  }
}

// ── Helpers ─────────────────────────────────────────────────────────────────

/** A small seeded random generator, so each plate always looks the same. */
function rng(seed: string) {
  let a = 1779033703;
  for (const ch of seed) a = Math.imul(a ^ ch.charCodeAt(0), 3432918353) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** An irregular, rounded blob: a piece of chicken, a crumb, a chunk of meat. */
function blob(r: () => number, cx: number, cy: number, rad: number, bumps = 7, rough = 0.28) {
  const pts = Array.from({ length: bumps }, (_, k) => {
    const a = (k / bumps) * Math.PI * 2 + r() * 0.4;
    const d = rad * (1 - rough / 2 + r() * rough);
    return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[bumps - 1], pts[0]).join(' ')}`;
  for (let k = 0; k < bumps; k++) {
    const m = mid(pts[k], pts[(k + 1) % bumps]);
    d += ` Q${pts[k].join(' ')} ${m.join(' ')}`;
  }
  return d + 'Z';
}

const pick = <T,>(r: () => number, xs: T[]) => xs[Math.floor(r() * xs.length)];

/** Scatter points inside a circle. */
function inCircle(r: () => number, cx: number, cy: number, rad: number) {
  const a = r() * Math.PI * 2;
  const d = Math.sqrt(r()) * rad;
  return [cx + Math.cos(a) * d, cy + Math.sin(a) * d];
}

function grains(r: () => number, n: number, cx: number, cy: number, rad: number, colors: string[], len = 2.6) {
  return Array.from({ length: n }, (_, k) => {
    const [x, y] = inCircle(r, cx, cy, rad);
    return <Ellipse key={k} cx={x} cy={y} rx={len} ry={len * 0.36} rotation={r() * 180} origin={`${x}, ${y}`} fill={pick(r, colors)} stroke="#CDBB98" strokeWidth={0.18} />;
  });
}

function herbs(r: () => number, n: number, cx: number, cy: number, rad: number, size = 1.1) {
  return Array.from({ length: n }, (_, k) => {
    const [x, y] = inCircle(r, cx, cy, rad);
    return <Ellipse key={k} cx={x} cy={y} rx={size * (0.7 + r() * 0.6)} ry={size * 0.5} rotation={r() * 180} origin={`${x}, ${y}`} fill={pick(r, ['#3E7B2A', '#4F8F33', '#2F6420'])} />;
  });
}

function specks(r: () => number, n: number, cx: number, cy: number, rad: number, colors: string[], size = 0.45) {
  return Array.from({ length: n }, (_, k) => {
    const [x, y] = inCircle(r, cx, cy, rad);
    return <Circle key={k} cx={x} cy={y} r={size * (0.6 + r() * 0.8)} fill={pick(r, colors)} />;
  });
}

// ── The dishes ──────────────────────────────────────────────────────────────

type Draw = (r: () => number, id: (s: string) => string) => ReactNode;

const riceBed = (r: () => number, id: (s: string) => string, colors = ['#FBF7EC', '#F4EBD6', '#FFFDF7', '#EFE3C8']) => (
  <G>
    <Circle cx={50} cy={50} r={44} fill={`url(#${id('rice')})`} />
    {grains(r, 170, 50, 50, 42, colors)}
  </G>
);

const DRAW: Record<Dish, Draw> = {
  kebab: (r, id) => (
    <G>
      {riceBed(r, id)}
      {/* A patch of saffron rice on top. */}
      {grains(r, 45, 38, 36, 12, ['#F3C24E', '#EDB03A', '#F7D57A'])}
      {specks(r, 40, 50, 50, 40, ['#7A1F24', '#5E1A1E'], 0.4)}
      {[0, 1].map((k) => {
        const y = 52 + k * 13;
        return (
          <G key={k} rotation={-14 + k * 6} origin="50, 58">
            <Rect x={14} y={y - 0.6} width={74} height={1.2} rx={0.6} fill={`url(#${id('steel')})`} />
            <Rect x={20} y={y - 5} width={56} height={10} rx={5} fill={`url(#${id('meat')})`} />
            {/* Finger ridges and char from the grill. */}
            {Array.from({ length: 9 }, (_, j) => (
              <Path key={j} d={`M${23 + j * 6} ${y - 4.4} q 1 4.4 0 8.8`} stroke="#3B1A0C" strokeOpacity={0.55} strokeWidth={0.9} fill="none" />
            ))}
            {specks(r, 14, 48, y, 5, ['#2A1208', '#1E0D05'], 0.6)}
            <Rect x={24} y={y - 4} width={48} height={2} rx={1} fill="#FFFFFF" opacity={0.14} />
          </G>
        );
      })}
      {/* Grilled tomato. */}
      <Circle cx={74} cy={30} r={10} fill={`url(#${id('tomato')})`} />
      {specks(r, 8, 74, 30, 7, ['#3A0E08'], 0.9)}
      <Ellipse cx={71} cy={26} rx={3} ry={1.6} fill="#FFFFFF" opacity={0.35} />
      {herbs(r, 10, 30, 70, 10)}
    </G>
  ),
  rice: (r, id) => (
    <G>
      {riceBed(r, id, ['#FBF7EC', '#F6E7C2', '#F3C24E', '#E9A23B', '#FFFDF7', '#F2D28A'])}
      {Array.from({ length: 5 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 26);
        return (
          <G key={k}>
            <Path d={blob(r, x, y, 7.5, 8)} fill={`url(#${id('masala')})`} />
            <Path d={blob(r, x - 1.5, y - 1.5, 3, 6)} fill="#E08A4A" opacity={0.4} />
          </G>
        );
      })}
      {/* Fried onions. */}
      {Array.from({ length: 22 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 34);
        return <Path key={k} d={`M${x} ${y} q ${2 + r() * 2} ${-2 + r() * 4} ${4 + r() * 2} ${-1 + r() * 2}`} stroke={pick(r, ['#7A3A12', '#5C2A0C', '#93501E'])} strokeWidth={0.9} fill="none" strokeLinecap="round" />;
      })}
      {herbs(r, 16, 50, 50, 34, 1.3)}
      {/* Half a boiled egg. */}
      <Ellipse cx={68} cy={64} rx={7} ry={5.5} fill="#FFFDF6" stroke="#E6DCC8" strokeWidth={0.4} />
      <Circle cx={68} cy={64} r={3.2} fill="#F2B33D" />
    </G>
  ),
  taco: (r, id) => (
    <G>
      {[
        [34, 36],
        [64, 38],
        [48, 66],
      ].map(([x, y], k) => (
        <G key={k}>
          <Circle cx={x} cy={y + 1.2} r={19} fill="#000000" opacity={0.18} />
          <Circle cx={x} cy={y} r={19} fill={`url(#${id('tortilla')})`} />
          {specks(r, 12, x, y, 17, ['#B37A3A', '#9C6630'], 0.9)}
          {Array.from({ length: 11 }, (_, j) => {
            const [mx, my] = inCircle(r, x, y, 11);
            return <Path key={j} d={blob(r, mx, my, 2.4 + r() * 1.4, 6, 0.5)} fill={pick(r, ['#8A3B1C', '#6E2C13', '#A0481F'])} />;
          })}
          {Array.from({ length: 9 }, (_, j) => {
            const [ox, oy] = inCircle(r, x, y, 11);
            return <Rect key={j} x={ox} y={oy} width={1.6} height={1.6} rotation={r() * 90} origin={`${ox}, ${oy}`} fill="#F7F3EA" />;
          })}
          {herbs(r, 10, x, y, 11, 1)}
        </G>
      ))}
      {/* Lime wedge. */}
      <Path d="M76 66 a 9 9 0 0 1 -14 12 z" fill="#7DAA35" />
      <Path d="M74.6 67.6 a 7 7 0 0 1 -11 9.3 z" fill="#D8EAA0" />
    </G>
  ),
  flatbread: (r, id) => (
    <G>
      <Circle cx={50} cy={51} r={41} fill="#000000" opacity={0.15} />
      <Path d={blob(r, 50, 50, 41, 14, 0.08)} fill={`url(#${id('bread')})`} />
      {specks(r, 26, 50, 50, 38, ['#6B3A16', '#4A2810'], 1.2)}
      {/* Sumac onions and chicken. */}
      {Array.from({ length: 30 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 28);
        return <Path key={k} d={`M${x} ${y} q ${3 * r()} ${-3 + 6 * r()} ${5 + 2 * r()} ${-2 + 4 * r()}`} stroke={pick(r, ['#7B2D3A', '#8E3B2C', '#A24E2A', '#6A2433'])} strokeWidth={1.3} fill="none" strokeLinecap="round" />;
      })}
      {Array.from({ length: 6 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 22);
        return <Path key={k} d={blob(r, x, y, 5, 7)} fill={`url(#${id('chicken')})`} />;
      })}
      {Array.from({ length: 14 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 26);
        return <Ellipse key={k} cx={x} cy={y} rx={1.4} ry={0.8} rotation={r() * 180} origin={`${x}, ${y}`} fill="#F3E6C4" />;
      })}
      {specks(r, 60, 50, 50, 30, ['#6A1E2A', '#7B2D3A'], 0.35)}
      {herbs(r, 10, 50, 50, 26)}
    </G>
  ),
  burger: (r, id) => (
    <G>
      {/* Fries. */}
      {Array.from({ length: 16 }, (_, k) => {
        const x = 58 + r() * 26;
        const y = 50 + r() * 30;
        const a = r() * 180;
        return (
          <G key={k} rotation={a} origin={`${x}, ${y}`}>
            <Rect x={x - 9} y={y - 1.6} width={18} height={3.2} rx={1} fill={`url(#${id('fry')})`} />
          </G>
        );
      })}
      <Circle cx={40} cy={44} r={26} fill="#000000" opacity={0.2} />
      <Circle cx={39} cy={42} r={26} fill="#5A2A14" />
      <Circle cx={39} cy={41} r={25} fill={`url(#${id('bun')})`} />
      {Array.from({ length: 28 }, (_, k) => {
        const [x, y] = inCircle(r, 39, 41, 19);
        return <Ellipse key={k} cx={x} cy={y} rx={1.2} ry={0.6} rotation={r() * 180} origin={`${x}, ${y}`} fill="#FBF1D6" />;
      })}
      <Ellipse cx={31} cy={32} rx={9} ry={5} fill="#FFFFFF" opacity={0.18} rotation={-30} origin="31, 32" />
    </G>
  ),
  fried: (r, id) => (
    <G>
      {Array.from({ length: 14 }, (_, k) => {
        const [x, y] = inCircle(r, 44, 50, 26);
        return (
          <G key={k}>
            <Path d={blob(r, x + 0.8, y + 1.2, 7, 9, 0.35)} fill="#000000" opacity={0.18} />
            <Path d={blob(r, x, y, 7, 9, 0.35)} fill={`url(#${id('crust')})`} />
            {specks(r, 6, x, y, 5, ['#8A4A14', '#F2C27A'], 0.55)}
          </G>
        );
      })}
      {/* A ramekin of sauce. */}
      <Circle cx={76} cy={68} r={11} fill="#E9E4DD" />
      <Circle cx={76} cy={68} r={9} fill={`url(#${id('sauce')})`} />
      <Ellipse cx={73} cy={65} rx={3} ry={1.5} fill="#FFFFFF" opacity={0.5} />
    </G>
  ),
  sweet: (r, id) => (
    <G>
      <Circle cx={50} cy={51} r={36} fill="#000000" opacity={0.15} />
      <Circle cx={50} cy={50} r={36} fill={`url(#${id('kunafa')})`} />
      {Array.from({ length: 160 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 34);
        const a = r() * Math.PI * 2;
        return <Path key={k} d={`M${x} ${y} l ${Math.cos(a) * 4} ${Math.sin(a) * 4}`} stroke={pick(r, ['#E07A1F', '#F29B38', '#C8611A', '#F7B451'])} strokeWidth={0.6} strokeLinecap="round" />;
      })}
      {specks(r, 70, 50, 50, 12, ['#7FA83A', '#9BC24E', '#5E8A2A'], 0.8)}
      <Ellipse cx={40} cy={38} rx={14} ry={6} fill="#FFFFFF" opacity={0.16} rotation={-25} origin="40, 38" />
    </G>
  ),
  noodle: (r, id) => (
    <G>
      <Circle cx={50} cy={50} r={42} fill={`url(#${id('broth')})`} />
      {Array.from({ length: 40 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 28);
        return (
          <Path
            key={k}
            d={`M${x} ${y} c ${-8 + 16 * r()} ${-8 + 16 * r()}, ${-8 + 16 * r()} ${-8 + 16 * r()}, ${-10 + 20 * r()} ${-10 + 20 * r()}`}
            stroke={pick(r, ['#F2DFA8', '#E8CF8A', '#F7E8BE'])}
            strokeWidth={1.4}
            fill="none"
            strokeLinecap="round"
          />
        );
      })}
      {Array.from({ length: 4 }, (_, k) => {
        const [x, y] = inCircle(r, 50, 50, 26);
        return <Ellipse key={k} cx={x} cy={y} rx={7} ry={3.5} rotation={r() * 180} origin={`${x}, ${y}`} fill="#4F8F33" />;
      })}
      {specks(r, 30, 50, 50, 30, ['#B3261E', '#8E1C16'], 0.6)}
    </G>
  ),
  dumpling: (r, id) => (
    <G>
      {Array.from({ length: 6 }, (_, k) => {
        const a = (k / 6) * Math.PI * 2;
        const x = 50 + Math.cos(a) * 23;
        const y = 50 + Math.sin(a) * 23;
        const rot = (a * 180) / Math.PI + 90;
        return (
          <G key={k} rotation={rot} origin={`${x}, ${y}`}>
            <Ellipse cx={x + 0.8} cy={y + 1.2} rx={12} ry={8} fill="#000000" opacity={0.15} />
            <Path d={`M${x - 12} ${y + 3} Q ${x} ${y - 13} ${x + 12} ${y + 3} Q ${x} ${y + 8} ${x - 12} ${y + 3} Z`} fill={`url(#${id('dough')})`} />
            {[-6, -2, 2, 6].map((dx) => (
              <Path key={dx} d={`M${x + dx} ${y - 5.5 + Math.abs(dx) * 0.4} q 0.8 2.5 0 4`} stroke="#D8C7A6" strokeWidth={0.6} fill="none" />
            ))}
          </G>
        );
      })}
      <Circle cx={50} cy={50} r={9} fill="#2B1A12" />
      <Circle cx={50} cy={50} r={7.5} fill="#4A2A18" />
      {herbs(r, 8, 50, 50, 6, 0.8)}
    </G>
  ),
};

/** All the gradients the dishes use, defined once per drawing. */
function Gradients({ id }: { id: (s: string) => string }) {
  const radial = (name: string, stops: [number, string, number?][], cx = '40%', cy = '35%') => (
    <RadialGradient key={name} id={id(name)} cx={cx} cy={cy} r="70%">
      {stops.map(([o, c, op]) => (
        <Stop key={o} offset={o} stopColor={c} stopOpacity={op ?? 1} />
      ))}
    </RadialGradient>
  );
  return (
    <Defs>
      {radial('rice', [
        [0, '#FFFDF6'],
        [1, '#E6D9BD'],
      ])}
      {radial('tomato', [
        [0, '#F0623F'],
        [0.7, '#C2321C'],
        [1, '#7A1C10'],
      ])}
      {radial('masala', [
        [0, '#D9783A'],
        [0.6, '#B0501F'],
        [1, '#6E2A0E'],
      ])}
      {radial('tortilla', [
        [0, '#F5DCA2'],
        [0.8, '#E8C27C'],
        [1, '#C9964F'],
      ])}
      {radial('bread', [
        [0, '#E9BE7C'],
        [0.75, '#CF8F48'],
        [1, '#9C5E25'],
      ])}
      {radial('chicken', [
        [0, '#E6B27A'],
        [1, '#A9652E'],
      ])}
      {radial('bun', [
        [0, '#F0B867'],
        [0.6, '#D98A35'],
        [1, '#9E5418'],
      ])}
      {radial('crust', [
        [0, '#F2C273'],
        [0.6, '#D48E3A'],
        [1, '#8E4E14'],
      ])}
      {radial('sauce', [
        [0, '#F3A15B'],
        [1, '#C8642A'],
      ])}
      {radial('kunafa', [
        [0, '#F7A645'],
        [1, '#B8551A'],
      ])}
      {radial('broth', [
        [0, '#D99A4E'],
        [1, '#8E4A1C'],
      ])}
      {radial('dough', [
        [0, '#FFFBF2'],
        [1, '#E3D3B4'],
      ])}
      <LinearGradient id={id('meat')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#4A200E" />
        <Stop offset="0.45" stopColor="#9A5228" />
        <Stop offset="1" stopColor="#3E1A0A" />
      </LinearGradient>
      <LinearGradient id={id('steel')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#F2F2F2" />
        <Stop offset="1" stopColor="#8C8C8C" />
      </LinearGradient>
      <LinearGradient id={id('fry')} x1="0" y1="0" x2="0" y2="1">
        <Stop offset="0" stopColor="#F9D77A" />
        <Stop offset="0.5" stopColor="#EDB648" />
        <Stop offset="1" stopColor="#C98A26" />
      </LinearGradient>
    </Defs>
  );
}

function useSvgId(seed: string) {
  const raw = useId();
  const base = `f${raw.replace(/[^a-zA-Z0-9]/g, '')}${seed.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8)}`;
  return (s: string) => `${base}${s}`;
}

/** The dish, drawn to fill a well of `size` points. */
export function FoodArt({ dish, seed, size }: { dish: Dish; seed: string; size: number }) {
  const id = useSvgId(seed);
  const body = useMemo(() => DRAW[dish](rng(seed + dish), id), [dish, seed]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Gradients id={id} />
      {body}
    </Svg>
  );
}

/** What's left after the meal: a smear of sauce, crumbs, a few grains. */
export function Leftovers({ dish, seed, size }: { dish: Dish; seed: string; size: number }) {
  const body = useMemo(() => {
    const r = rng(seed + 'left');
    const sauce = { kebab: '#B0501F', rice: '#C77A2A', taco: '#8A3B1C', flatbread: '#7B2D3A', burger: '#C8642A', fried: '#D9813A', sweet: '#E0962F', noodle: '#9A5626', dumpling: '#4A2A18' }[dish];
    const crumbs = { kebab: ['#FBF7EC', '#6B2A12'], rice: ['#F3C24E', '#FBF7EC'], taco: ['#E8C27C', '#6E2C13'], flatbread: ['#CF8F48', '#7B2D3A'], burger: ['#D98A35', '#FBF1D6'], fried: ['#D48E3A', '#8E4E14'], sweet: ['#E07A1F', '#7FA83A'], noodle: ['#F2DFA8', '#4F8F33'], dumpling: ['#E3D3B4', '#2B1A12'] }[dish];
    const sx = 30 + r() * 20;
    const sy = 40 + r() * 20;
    return (
      <G>
        {/* A swipe of sauce where the last bite was mopped up. */}
        <Path d={`M${sx} ${sy} q 14 ${-8 + r() * 6} ${28 + r() * 6} ${2 + r() * 6}`} stroke={sauce} strokeOpacity={0.28} strokeWidth={9} strokeLinecap="round" fill="none" />
        <Path d={`M${sx + 2} ${sy + 1} q 13 ${-7 + r() * 6} ${25} ${2 + r() * 5}`} stroke={sauce} strokeOpacity={0.45} strokeWidth={3} strokeLinecap="round" fill="none" />
        <Path d={blob(r, 64 + r() * 8, 62 + r() * 8, 3.5, 7, 0.6)} fill={sauce} opacity={0.5} />
        {Array.from({ length: 16 }, (_, k) => {
          const [x, y] = inCircle(r, 50, 50, 36);
          return <Path key={k} d={blob(r, x, y, 0.6 + r() * 1.2, 5, 0.6)} fill={pick(r, crumbs)} />;
        })}
        {dish === 'kebab' || dish === 'rice'
          ? Array.from({ length: 7 }, (_, k) => {
              const [x, y] = inCircle(r, 50, 50, 30);
              return <Ellipse key={`g${k}`} cx={x} cy={y} rx={2.4} ry={0.9} rotation={r() * 180} origin={`${x}, ${y}`} fill="#FBF7EC" stroke="#CDBB98" strokeWidth={0.2} />;
            })
          : null}
      </G>
    );
  }, [dish, seed]);
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      {body}
    </Svg>
  );
}
