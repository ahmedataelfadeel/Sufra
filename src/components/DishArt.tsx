// Drawn food for a plate's well: an illustration of the dish that was ordered, used when the
// meal has no photo of its own. Each dish is drawn top-down in a 100×100 box, lit from the top
// left like the plate, with every piece sitting in its own soft shadow so the food has height.
// `Leftovers` is the same well after the meal: a wipe of sauce and a few crumbs.
import type { ReactNode } from 'react';
import Svg, { Circle, Defs, Ellipse, FeGaussianBlur, Filter, G, LinearGradient, Path, RadialGradient, Rect, Stop } from 'react-native-svg';

import type { DishKind } from '../data/dishes';

// ── Helpers ─────────────────────────────────────────────────────────────────

/** A small seeded random generator, so a plate always looks the same. */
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
type R = () => number;

const pick = <T,>(r: R, xs: T[]) => xs[Math.floor(r() * xs.length)];

/** An irregular rounded blob: a piece of chicken, a chunk of meat, a crumb. */
function blob(r: R, cx: number, cy: number, rx: number, ry = rx, bumps = 8, rough = 0.26, turn = 0) {
  const pts = Array.from({ length: bumps }, (_, k) => {
    const a = (k / bumps) * Math.PI * 2 + r() * 0.35;
    const d = 1 - rough / 2 + r() * rough;
    const x = Math.cos(a) * rx * d;
    const y = Math.sin(a) * ry * d;
    return [cx + x * Math.cos(turn) - y * Math.sin(turn), cy + x * Math.sin(turn) + y * Math.cos(turn)];
  });
  const mid = (p: number[], q: number[]) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
  let d = `M${mid(pts[bumps - 1], pts[0]).map(f).join(' ')}`;
  for (let k = 0; k < bumps; k++) d += ` Q${pts[k].map(f).join(' ')} ${mid(pts[k], pts[(k + 1) % bumps]).map(f).join(' ')}`;
  return d + 'Z';
}
const f = (n: number) => n.toFixed(2);

/** A point inside an ellipse, spread evenly. */
function inside(r: R, cx: number, cy: number, rx: number, ry = rx): [number, number] {
  const a = r() * Math.PI * 2;
  const d = Math.sqrt(r());
  return [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
}

/**
 * Collects the gradients a dish uses, so each drawing only declares what it needs. Every
 * gradient is a lit top, the colour itself, and a shaded underside.
 */
class Kit {
  defs: ReactNode[] = [];
  private seen = new Set<string>();
  constructor(readonly p: string) {}
  /** A rounded piece lit from the top left. */
  lit(name: string, light: string, base: string, dark: string) {
    const id = `${this.p}${name}`;
    if (!this.seen.has(id)) {
      this.seen.add(id);
      this.defs.push(
        <RadialGradient key={id} id={id} cx="34%" cy="28%" r="78%">
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.5" stopColor={base} />
          <Stop offset="1" stopColor={dark} />
        </RadialGradient>,
      );
    }
    return `url(#${id})`;
  }
  /** A long piece (a kebab, a strip) lit along its top edge. */
  band(name: string, light: string, base: string, dark: string) {
    const id = `${this.p}${name}`;
    if (!this.seen.has(id)) {
      this.seen.add(id);
      this.defs.push(
        <LinearGradient key={id} id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor={light} />
          <Stop offset="0.45" stopColor={base} />
          <Stop offset="1" stopColor={dark} />
        </LinearGradient>,
      );
    }
    return `url(#${id})`;
  }
  get soft() {
    return `url(#${this.p}soft)`;
  }
}

/** Shadows for a set of shapes: the same outlines, dark, blurred and pushed down-right. */
function Shade({ k, d, o = 0.34, dx = 1.3, dy = 2 }: { k: Kit; d: string[]; o?: number; dx?: number; dy?: number }) {
  return (
    <G filter={k.soft} opacity={o}>
      {d.map((p, i) => (
        <Path key={i} d={p} fill="#2A1406" transform={`translate(${dx} ${dy})`} />
      ))}
    </G>
  );
}

/** A small bright highlight on the lit side of a piece. */
const glint = (x: number, y: number, rx: number, o = 0.4, key?: string | number) => (
  <Ellipse key={key} cx={x} cy={y} rx={rx} ry={rx * 0.55} rotation={-30} origin={`${f(x)}, ${f(y)}`} fill="#FFFFFF" opacity={o} />
);

/** A bed of rice: a soft mound, then individual grains on it, some stained with saffron. */
function rice(k: Kit, r: R, cx: number, cy: number, rx: number, ry: number, n: number, saffron = 0.25, key = 'rice') {
  const mound = blob(r, cx, cy, rx, ry, 10, 0.12);
  const white = ['#FFFDF6', '#FBF5E6', '#F6EDD7', '#FFFFFF'];
  const gold = ['#F6CF68', '#F0B93E', '#E99B2A', '#F8DC8A'];
  return (
    <G key={key}>
      <Shade k={k} d={[mound]} o={0.3} />
      <Path d={mound} fill={k.lit('rice', '#FFFDF7', '#F3EAD6', '#D9C9A6')} />
      {Array.from({ length: n }, (_, j) => {
        const [x, y] = inside(r, cx, cy, rx * 0.94, ry * 0.94);
        // Grains on the far side of the mound sit in shade.
        const shade = (x - cx) / rx + (y - cy) / ry > 0.9;
        const fill = r() < saffron ? pick(r, gold) : shade ? '#E9DEC4' : pick(r, white);
        return <Ellipse key={j} cx={x} cy={y} rx={1.75} ry={0.62} rotation={r() * 180} origin={`${f(x)}, ${f(y)}`} fill={fill} stroke="#C9B48C" strokeWidth={0.14} />;
      })}
    </G>
  );
}

/** Chopped parsley or cilantro, scattered. */
function herbs(r: R, n: number, cx: number, cy: number, rx: number, ry = rx, size = 1.2, key = 'herbs') {
  return (
    <G key={key}>
      {Array.from({ length: n }, (_, j) => {
        const [x, y] = inside(r, cx, cy, rx, ry);
        const s = size * (0.6 + r() * 0.8);
        return <Path key={j} d={blob(r, x, y, s, s * 0.7, 5, 0.5, r() * 3)} fill={pick(r, ['#3F7D27', '#4E9431', '#2F661D', '#5DA23A'])} />;
      })}
    </G>
  );
}

/** Fine dots: sumac, chili, pepper, char. */
function specks(r: R, n: number, cx: number, cy: number, rx: number, ry: number, colors: string[], size = 0.4, key = 'specks') {
  return (
    <G key={key}>
      {Array.from({ length: n }, (_, j) => {
        const [x, y] = inside(r, cx, cy, rx, ry);
        return <Circle key={j} cx={x} cy={y} r={size * (0.5 + r())} fill={pick(r, colors)} />;
      })}
    </G>
  );
}

/** A lemon or lime wedge, seen from above: peel, pith and juicy segments. */
function wedge(k: Kit, x: number, y: number, s: number, turn: number, lime = false) {
  const peel = lime ? ['#9BCB4C', '#5E9A23', '#3E6E14'] : ['#FFF08A', '#F4CF2A', '#C99A10'];
  const flesh = lime ? '#D6EC9A' : '#FFF4B0';
  const d = `M${-s} 0 A ${s} ${s} 0 0 0 ${s} 0 Z`;
  return (
    <G transform={`translate(${f(x)} ${f(y)}) rotate(${f(turn)})`}>
      <Shade k={k} d={[d]} o={0.3} dx={0.8} dy={1.4} />
      <Path d={d} fill={k.lit(lime ? 'lime' : 'lemon', peel[0], peel[1], peel[2])} />
      <Path d={`M${-s * 0.84} 0 A ${s * 0.84} ${s * 0.84} 0 0 0 ${s * 0.84} 0 Z`} fill="#FFFBEA" />
      <Path d={`M${-s * 0.74} 0 A ${s * 0.74} ${s * 0.74} 0 0 0 ${s * 0.74} 0 Z`} fill={flesh} />
      {[-50, -25, 0, 25, 50].map((a) => (
        <Path key={a} d={`M0 ${s * 0.08} L ${f(Math.sin((a * Math.PI) / 180) * s * 0.72)} ${f(Math.cos((a * Math.PI) / 180) * s * 0.72)}`} stroke="#FFFDF2" strokeWidth={0.5} />
      ))}
      <Rect x={-s} y={-0.5} width={s * 2} height={1} fill={lime ? '#C8E28A' : '#FFF7C6'} opacity={0.9} />
    </G>
  );
}

/** A grilled tomato half: glossy skin, blistered and charred in places. */
function tomato(k: Kit, r: R, x: number, y: number, s: number) {
  const d = blob(r, x, y, s, s, 9, 0.12);
  return (
    <G>
      <Shade k={k} d={[d]} />
      <Path d={d} fill={k.lit('tomato', '#FF8A6A', '#D8321E', '#7E130C')} />
      <Path d={blob(r, x - s * 0.05, y - s * 0.05, s * 0.62, s * 0.62, 7, 0.2)} fill="#E8553A" opacity={0.7} />
      {Array.from({ length: 6 }, (_, j) => {
        const a = (j / 6) * Math.PI * 2;
        return <Ellipse key={j} cx={x + Math.cos(a) * s * 0.34} cy={y + Math.sin(a) * s * 0.34} rx={s * 0.12} ry={s * 0.07} rotation={(a * 180) / Math.PI} origin={`${f(x + Math.cos(a) * s * 0.34)}, ${f(y + Math.sin(a) * s * 0.34)}`} fill="#F7C36A" opacity={0.85} />;
      })}
      {specks(r, 7, x + s * 0.2, y + s * 0.15, s * 0.6, s * 0.6, ['#3A0E06', '#2A0A04'], s * 0.08, 'char')}
      {glint(x - s * 0.4, y - s * 0.45, s * 0.28, 0.55)}
    </G>
  );
}

/** A small dish of sauce: the ramekin's rim, then the sauce with a sheen on it. */
function ramekin(k: Kit, x: number, y: number, s: number, sauce: [string, string, string], name: string) {
  return (
    <G>
      <Shade k={k} d={[`M${x - s} ${y} a ${s} ${s} 0 1 0 ${s * 2} 0 a ${s} ${s} 0 1 0 ${-s * 2} 0`]} o={0.38} />
      <Circle cx={x} cy={y} r={s} fill={k.lit('cup', '#FFFFFF', '#F1ECE6', '#C9C0B6')} />
      <Circle cx={x} cy={y} r={s * 0.8} fill={k.lit(name, sauce[0], sauce[1], sauce[2])} />
      <Ellipse cx={x - s * 0.3} cy={y - s * 0.32} rx={s * 0.3} ry={s * 0.14} rotation={-30} origin={`${f(x - s * 0.3)}, ${f(y - s * 0.32)}`} fill="#FFFFFF" opacity={0.5} />
    </G>
  );
}

// ── The dishes ──────────────────────────────────────────────────────────────

type Draw = (k: Kit, r: R) => ReactNode;

const MEAT = ['#B8682F', '#86401A', '#3F1B08'] as const;

const DRAW: Record<DishKind, Draw> = {
  // Lamb shish: two skewers of charred cubes with peppers and onion over saffron rice.
  lamb_kebab: (k, r) => {
    const skewers = [
      { y: 40, turn: -12 },
      { y: 58, turn: -8 },
    ];
    return (
      <G>
        {rice(k, r, 46, 60, 34, 28, 170, 0.3)}
        {skewers.map((s, i) => {
          const pieces: { d: string; kind: 'meat' | 'red' | 'green' | 'onion'; x: number }[] = [];
          let x = 18;
          let j = 0;
          while (x < 80) {
            const kind = j % 3 === 2 ? pick(r, ['red', 'green', 'onion'] as const) : 'meat';
            const w = kind === 'meat' ? 6.2 : 3.6;
            pieces.push({ d: blob(r, x + w / 2, s.y, w, kind === 'meat' ? 6 : 5, 7, kind === 'meat' ? 0.3 : 0.18), kind, x: x + w / 2 });
            x += w * 1.75;
            j++;
          }
          const fills = {
            meat: k.lit('lamb', MEAT[0], MEAT[1], MEAT[2]),
            red: k.lit('rpep', '#FF7A5C', '#D42A17', '#7A0E06'),
            green: k.lit('gpep', '#9FD660', '#4E8F25', '#25510C'),
            onion: k.lit('onion', '#FFFFFF', '#F1E7EC', '#C7B0BE'),
          };
          return (
            <G key={i} transform={`rotate(${s.turn} 50 ${s.y})`}>
              <Rect x={8} y={s.y - 0.7} width={86} height={1.4} rx={0.7} fill="#8F8A84" />
              <Rect x={8} y={s.y - 0.7} width={86} height={0.5} rx={0.25} fill="#E6E2DC" />
              <Shade k={k} d={pieces.map((p) => p.d)} />
              {pieces.map((p, n) => (
                <G key={n}>
                  <Path d={p.d} fill={fills[p.kind]} />
                  {p.kind === 'meat' ? (
                    <>
                      <Path d={`M${f(p.x - 3.5)} ${f(s.y - 1.5)} l 7 -1.6 M${f(p.x - 3.8)} ${f(s.y + 2)} l 7 -1.6`} stroke="#200B03" strokeWidth={1.1} strokeLinecap="round" opacity={0.7} />
                      {glint(p.x - 2.4, s.y - 3.4, 1.6, 0.28)}
                    </>
                  ) : (
                    glint(p.x - 1.2, s.y - 2.6, 1.1, 0.5)
                  )}
                </G>
              ))}
            </G>
          );
        })}
        {tomato(k, r, 78, 76, 8)}
        {wedge(k, 22, 74, 8, 200)}
        {herbs(r, 26, 50, 52, 30, 26, 1)}
      </G>
    );
  },

  // Koobideh: two long minced-meat kebabs pressed with finger ridges, on saffron rice, with a
  // grilled tomato and a charred chili.
  koobideh: (k, r) => {
    const logs = [
      { y: 42, turn: -6 },
      { y: 56, turn: -3 },
    ];
    return (
      <G>
        {rice(k, r, 50, 56, 38, 32, 190, 0.18)}
        {specks(r, 40, 50, 60, 30, 22, ['#F0B93E', '#E99B2A'], 0.9, 'saffron')}
        {logs.map((l, i) => {
          const d = `M18 ${l.y - 4.6} H78 a 4.6 4.6 0 0 1 0 9.2 H18 a 4.6 4.6 0 0 1 0 -9.2 Z`;
          return (
            <G key={i} transform={`rotate(${l.turn} 50 ${l.y})`}>
              <Shade k={k} d={[d]} o={0.4} />
              <Path d={d} fill={k.band('kub', '#B9692F', '#7E3A16', '#3A1606')} />
              {Array.from({ length: 11 }, (_, j) => (
                <G key={j}>
                  <Path d={`M${20 + j * 5.6} ${l.y - 4.2} q 1.3 4.2 0 8.4`} stroke="#2A0F04" strokeOpacity={0.55} strokeWidth={1} fill="none" />
                  <Path d={`M${21.4 + j * 5.6} ${l.y - 3.8} q 1 3.4 0 6.6`} stroke="#D9945A" strokeOpacity={0.35} strokeWidth={0.6} fill="none" />
                </G>
              ))}
              {specks(r, 22, 48, l.y, 28, 3.5, ['#1C0A03', '#2E1206'], 0.55, 'char')}
              <Rect x={20} y={l.y - 3.8} width={56} height={1.6} rx={0.8} fill="#FFFFFF" opacity={0.16} />
            </G>
          );
        })}
        {tomato(k, r, 74, 75, 9)}
        {/* A charred green chili. */}
        <G transform="rotate(28 30 76)">
          <Shade k={k} d={['M14 76 Q 30 70 46 76 Q 30 80 14 76 Z']} />
          <Path d="M14 76 Q 30 70 46 76 Q 30 80 14 76 Z" fill={k.band('chili', '#8FC255', '#4C8424', '#24480C')} />
          {specks(r, 10, 30, 75.5, 13, 1.6, ['#1D2A0A', '#2D1A06'], 0.6, 'chilichar')}
          <Path d="M46 76 q 3 -1 4 -3" stroke="#6A8A3A" strokeWidth={1.2} fill="none" strokeLinecap="round" />
        </G>
        {/* Sumac onions. */}
        {Array.from({ length: 5 }, (_, j) => {
          const [x, y] = inside(r, 26, 28, 7, 5);
          return <Ellipse key={j} cx={x} cy={y} rx={3} ry={1.8} rotation={r() * 180} origin={`${f(x)}, ${f(y)}`} fill="none" stroke="#B24A6E" strokeWidth={0.9} opacity={0.85} />;
        })}
      </G>
    );
  },

  // Chicken biryani: a heap of long-grain rice streaked with saffron, masala chicken, fried
  // onions, cilantro and half a boiled egg.
  biryani: (k, r) => {
    const chicken = [
      [40, 38, 9.5],
      [63, 42, 8.5],
      [46, 60, 10],
      [68, 64, 8],
      [30, 70, 7],
    ].map(([x, y, s]) => ({ x, y, s, d: blob(r, x, y, s, s * 0.7, 10, 0.45, r() * 3) }));
    return (
      <G>
        {rice(k, r, 50, 52, 44, 42, 330, 0.42)}
        <Shade k={k} d={chicken.map((c) => c.d)} o={0.38} />
        {chicken.map((c, i) => (
          <G key={i}>
            <Path d={c.d} fill={k.lit('masala', '#D88A3C', '#A4501C', '#5A220A')} />
            <Path d={blob(r, c.x + c.s * 0.1, c.y + c.s * 0.1, c.s * 0.6, c.s * 0.5, 7, 0.4)} fill="#B83A16" opacity={0.35} />
            {glint(c.x - c.s * 0.4, c.y - c.s * 0.4, c.s * 0.3, 0.3)}
          </G>
        ))}
        {/* Fried onions. */}
        {Array.from({ length: 22 }, (_, j) => {
          const [x, y] = inside(r, 50, 50, 34, 32);
          return <Path key={j} d={`M${f(x)} ${f(y)} q ${f(2 + r() * 2)} ${f(-2 + r() * 4)} ${f(4 + r() * 2)} ${f(-1 + r() * 2)}`} stroke={pick(r, ['#7A3B12', '#9A5220', '#5E2A0C'])} strokeWidth={0.9} fill="none" strokeLinecap="round" />;
        })}
        {/* Half a boiled egg. */}
        <G>
          <Shade k={k} d={['M18 52 a 8 6 0 1 0 16 0 a 8 6 0 1 0 -16 0']} />
          <Ellipse cx={26} cy={52} rx={8} ry={6} fill={k.lit('white', '#FFFFFF', '#F7F3EC', '#D6CEC2')} />
          <Circle cx={26.5} cy={52.5} r={3.4} fill={k.lit('yolk', '#FFE07A', '#F2B32A', '#C9801A')} />
        </G>
        {herbs(r, 34, 50, 50, 36, 34, 1.3)}
      </G>
    );
  },

  // Quesatacos: three griddled tortillas folded over, crisp and orange from the consommé, with
  // onion, cilantro, a lime wedge and a cup of consommé for dipping.
  quesataco: (k, r) => {
    const tacos = [
      { x: 27, y: 32, turn: 18 },
      { x: 50, y: 45, turn: 18 },
      { x: 73, y: 58, turn: 18 },
    ];
    // A folded tortilla seen from above: the rounded edge on one side, the fold on the other.
    const shell = 'M-17 0 A 17 15 0 0 1 17 0 Z';
    return (
      <G>
        {tacos.map((t, i) => (
          <G key={i} transform={`translate(${t.x} ${t.y}) rotate(${t.turn}) scale(1.32)`}>
            <Shade k={k} d={[shell]} o={0.42} dx={1.6} dy={2.4} />
            {/* Filling spilling out at the fold. */}
            <Path d={blob(r, 0, 0.6, 16, 2.6, 10, 0.4)} fill="#7A2C10" />
            {Array.from({ length: 9 }, (_, j) => (
              <Rect key={j} x={-14 + j * 3.3 + r()} y={0.6 + r() * 1.6} width={1.6} height={1.4} rx={0.3} fill="#FFFDF5" />
            ))}
            {herbs(r, 7, 0, 1.4, 14, 1.4, 0.9, 'h')}
            <Path d={shell} fill={k.lit('tortilla', '#FFC46B', '#E0862A', '#9A4A12')} />
            {/* Crisp, darker patches where it fried. */}
            {Array.from({ length: 9 }, (_, j) => {
              const a = Math.PI + r() * Math.PI;
              const d = 5 + r() * 9;
              return <Path key={j} d={blob(r, Math.cos(a) * d, Math.sin(a) * d * 0.85, 1.6 + r() * 1.6, 1 + r(), 6, 0.5)} fill={pick(r, ['#A84E14', '#8C3C0C', '#C46A22'])} opacity={0.75} />;
            })}
            <Path d="M-14 -4 A 15 12 0 0 1 2 -13" stroke="#FFE2A8" strokeWidth={1} fill="none" opacity={0.55} strokeLinecap="round" />
          </G>
        ))}
        {ramekin(k, 24, 74, 13, ['#C8502A', '#8E2A10', '#4A1206'], 'consomme')}
        {/* Fat glistening on the consommé, and onion and cilantro on top. */}
        {Array.from({ length: 5 }, (_, j) => {
          const [x, y] = inside(r, 24, 74, 7.5);
          return <Circle key={j} cx={x} cy={y} r={0.8 + r() * 0.8} fill="#F0A04A" opacity={0.7} />;
        })}
        {herbs(r, 8, 24, 74, 6.5, 6.5, 0.9, 'ch')}
        {wedge(k, 74, 84, 10, 160, true)}
      </G>
    );
  },

  // Popcorn chicken: a heap of crisp, craggy fried bites with fried basil and a chili dip.
  popcorn_chicken: (k, r) => {
    const bites = Array.from({ length: 40 }, () => {
      const [x, y] = inside(r, 46, 48, 33, 31);
      const s = 5.6 + r() * 3;
      return { x, y, s, d: blob(r, x, y, s, s * (0.75 + r() * 0.2), 9, 0.42, r() * 3) };
    }).sort((a, b) => a.y - b.y);
    return (
      <G>
        <Shade k={k} d={bites.map((b) => b.d)} o={0.3} dx={1.8} dy={2.6} />
        {bites.map((b, i) => (
          <G key={i}>
            <Shade k={k} d={[b.d]} o={0.25} dx={0.7} dy={1.1} />
            <Path d={b.d} fill={k.lit('crumb', '#F6C976', '#D18A35', '#7C4013')} />
            {/* Craggy crust: bumps catching the light and pits in shade. */}
            {Array.from({ length: 5 }, (_, j) => {
              const [x, y] = inside(r, b.x, b.y, b.s * 0.7, b.s * 0.55);
              return <Circle key={j} cx={x} cy={y} r={0.5 + r() * 0.6} fill={j % 2 ? '#FBE0A6' : '#8E4A16'} opacity={0.75} />;
            })}
            {glint(b.x - b.s * 0.35, b.y - b.s * 0.38, b.s * 0.26, 0.3)}
          </G>
        ))}
        {/* Fried basil leaves, dark and glassy. */}
        {Array.from({ length: 7 }, (_, j) => {
          const [x, y] = inside(r, 46, 46, 30, 28);
          return <Path key={j} d={blob(r, x, y, 3.4, 1.8, 6, 0.2, r() * 3)} fill={pick(r, ['#2E5A1C', '#244A16', '#3A6B22'])} opacity={0.9} />;
        })}
        {specks(r, 40, 46, 48, 30, 28, ['#C2301A', '#8E1E0E'], 0.35)}
        {ramekin(k, 80, 78, 11, ['#FF8A5A', '#E0451E', '#8A1E08'], 'dip')}
      </G>
    );
  },

  // Chicken shawarma plate: sliced, edge-charred chicken over rice, a dollop of garlic sauce,
  // chopped salad, pink pickled turnips and a wedge of pita.
  shawarma_plate: (k, r) => {
    const strips = Array.from({ length: 28 }, () => {
      const [x, y] = inside(r, 56, 42, 21, 17);
      const t = r() * Math.PI;
      return { x, y, t, d: blob(r, x, y, 8.5, 3.3, 8, 0.3, t) };
    }).sort((a, b) => a.y - b.y);
    return (
      <G>
        {rice(k, r, 34, 46, 30, 32, 190, 0.35)}
        {/* Pita wedge, tucked at the top. */}
        <G>
          <Shade k={k} d={['M62 8 L 92 26 Q 80 34 66 30 Z']} />
          <Path d="M62 8 L 92 26 Q 80 34 66 30 Z" fill={k.lit('pita', '#F6DDAA', '#E2BC7A', '#A9814A')} />
          {specks(r, 8, 74, 22, 8, 5, ['#9A6A30', '#7A4E1E'], 0.9, 'pitaspots')}
        </G>
        <Shade k={k} d={strips.map((s) => s.d)} o={0.38} />
        {strips.map((s, i) => (
          <G key={i}>
            <Path d={s.d} fill={k.lit('shawarma', '#E8A85A', '#B86A28', '#6A3210')} />
            <Path d={blob(r, s.x + Math.cos(s.t) * 4, s.y + Math.sin(s.t) * 4, 2, 1.6, 6, 0.4)} fill="#4A1E06" opacity={0.6} />
            {glint(s.x - 1.6, s.y - 1.2, 1.4, 0.3)}
          </G>
        ))}
        {/* Garlic sauce. */}
        <G>
          <Shade k={k} d={[blob(r, 22, 72, 11, 9, 9, 0.18)]} />
          <Path d={blob(r, 22, 72, 11, 9, 9, 0.18)} fill={k.lit('toum', '#FFFFFF', '#F7F3EA', '#D8CFC0')} />
          <Path d="M16 71 q 5 -5 11 -1" stroke="#FFFFFF" strokeWidth={1.4} fill="none" strokeLinecap="round" opacity={0.9} />
        </G>
        {/* Chopped salad: tomato, cucumber, a little parsley. */}
        {Array.from({ length: 30 }, (_, j) => {
          const [x, y] = inside(r, 58, 76, 17, 11);
          const tom = j % 2 === 0;
          const d = blob(r, x, y, 3.1, 2.8, 5, 0.25, r() * 3);
          return (
            <G key={j}>
              <Path d={d} fill={tom ? k.lit('tom', '#FF7B62', '#D2301E', '#82140A') : k.lit('cuc', '#E9F5C8', '#9CCB62', '#3F7A1E')} />
              {glint(x - 0.8, y - 0.8, 0.7, 0.55)}
            </G>
          );
        })}
        {herbs(r, 30, 58, 76, 17, 11, 1.1, 'parsley')}
        {/* Pickled turnips. */}
        {Array.from({ length: 4 }, (_, j) => {
          const x = 78 + j * 2.6;
          const y = 58 + j * 3.4;
          const d = `M${x} ${y} l 9 2.4 l -0.8 2.6 l -9 -2.4 Z`;
          return (
            <G key={j}>
              <Shade k={k} d={[d]} o={0.25} dx={0.6} dy={1} />
              <Path d={d} fill={k.band('turnip', '#FF9CC6', '#E0488A', '#A0205A')} />
            </G>
          );
        })}
      </G>
    );
  },

  // Musakhan: taboon bread soaked in olive oil and piled with sumac onions, a roast chicken
  // quarter on top, toasted pine nuts scattered over.
  musakhan: (k, r) => {
    const bread = blob(r, 50, 50, 44, 43, 12, 0.08);
    const leg = blob(r, 54, 46, 21, 14, 11, 0.22, -0.4);
    const drum = blob(r, 34, 60, 8, 5.5, 8, 0.2, 0.6);
    return (
      <G>
        <Shade k={k} d={[bread]} o={0.3} />
        <Path d={bread} fill={k.lit('taboon', '#E2A863', '#B9762F', '#6E3A12')} />
        <Path d={blob(r, 50, 50, 38, 37, 12, 0.12)} fill="#7E2E22" opacity={0.85} />
        {/* Caramelised onions, purple-brown and glossy with oil and sumac. */}
        {Array.from({ length: 90 }, (_, j) => {
          const [x, y] = inside(r, 50, 50, 37, 36);
          const a = r() * Math.PI * 2;
          const l = 2.2 + r() * 2.6;
          return (
            <Path
              key={j}
              d={`M${f(x)} ${f(y)} q ${f(Math.cos(a) * l * 0.6 - Math.sin(a))} ${f(Math.sin(a) * l * 0.6 + Math.cos(a))} ${f(Math.cos(a) * l)} ${f(Math.sin(a) * l)}`}
              stroke={pick(r, ['#9C4A3A', '#6E2430', '#B05A3E', '#5A1C24', '#C46A48'])}
              strokeWidth={1.1}
              fill="none"
              strokeLinecap="round"
            />
          );
        })}
        {specks(r, 80, 50, 50, 37, 36, ['#8A1A1E', '#5E1014', '#A82A22'], 0.45, 'sumac')}
        <Shade k={k} d={[leg, drum]} o={0.45} dx={1.8} dy={2.6} />
        <Path d={drum} fill={k.lit('skin', '#E8A860', '#B8692A', '#5E2C0C')} />
        <Path d="M28 63 l -5 3" stroke="#F3E6CF" strokeWidth={2.2} strokeLinecap="round" />
        <Path d={leg} fill={k.lit('skin', '#E8A860', '#B8692A', '#5E2C0C')} />
        {[0, 1, 2, 3].map((j) => (
          <Path key={j} d={blob(r, 46 + j * 6, 42 + (j % 2) * 7, 4 + r() * 2, 2.5 + r(), 7, 0.5, -0.4)} fill="#7A3410" opacity={0.5} />
        ))}
        {specks(r, 40, 54, 46, 17, 11, ['#8A1A1E', '#A82A22', '#4A1A06'], 0.55, 'legsumac')}
        {specks(r, 14, 50, 42, 12, 7, ['#FFE2B0'], 0.5, 'crackle')}
        <Ellipse cx={47} cy={40} rx={6} ry={2.6} rotation={-25} origin="47, 40" fill="#FFF3DA" opacity={0.35} />
        {/* Pine nuts. */}
        {Array.from({ length: 22 }, (_, j) => {
          const [x, y] = inside(r, 50, 50, 34, 33);
          return <Ellipse key={j} cx={x} cy={y} rx={1.1} ry={0.55} rotation={r() * 180} origin={`${f(x)}, ${f(y)}`} fill={pick(r, ['#F6E2B4', '#E8C88A', '#FFF1D0'])} stroke="#B98A4A" strokeWidth={0.15} />;
        })}
        {herbs(r, 12, 50, 50, 30, 30, 0.9)}
      </G>
    );
  },
};

/** The sauce each dish leaves behind on the plate. */
const SMEAR: Record<DishKind, string> = {
  lamb_kebab: '#A0522D',
  koobideh: '#B4672C',
  biryani: '#D08A2A',
  quesataco: '#C2501E',
  popcorn_chicken: '#C9852F',
  shawarma_plate: '#C8A060',
  musakhan: '#8E3A28',
};

export function DishArt({ kind, seed, size }: { kind: DishKind; seed: string; size: number }) {
  const p = `d${kind.slice(0, 3)}${seed.replace(/[^a-zA-Z0-9]/g, '')}`;
  const k = new Kit(p);
  const body = DRAW[kind](k, rng(seed + kind));
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Defs>
        <Filter id={`${p}soft`} x="-20%" y="-20%" width="140%" height="140%">
          <FeGaussianBlur stdDeviation={1.1} />
        </Filter>
        {k.defs}
      </Defs>
      {body}
    </Svg>
  );
}

/** The well after the meal: a faint wipe of the dish's sauce and a few crumbs. */
export function Leftovers({ kind, seed, size }: { kind: DishKind; seed: string; size: number }) {
  const r = rng(seed + 'left');
  const c = SMEAR[kind];
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Path d={blob(r, 46, 54, 26, 14, 10, 0.5, -0.4)} fill={c} opacity={0.14} />
      <Path d={blob(r, 58, 46, 14, 6, 8, 0.5, -0.4)} fill={c} opacity={0.1} />
      {specks(r, 14, 50, 52, 26, 18, [c, '#E9DEC4', '#6A4A2A'], 0.5)}
    </Svg>
  );
}
