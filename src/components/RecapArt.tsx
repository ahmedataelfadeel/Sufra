// Graphic shapes for the monthly recap. Everything is drawn from a plate: rims, rings,
// a loose sauce swirl and a striped napkin. Colours come from the card, so they stay
// inside Sufra's rust, ink and white.
import Svg, { Circle, ClipPath, Defs, G, Line, Path, Rect } from 'react-native-svg';

/** A plate seen from above: a rim, a fine ring, and the well. */
export function Plate({ size, rim, well, line }: { size: number; rim: string; well: string; line: string }) {
  const r = size / 2;
  return (
    <Svg width={size} height={size}>
      <Circle cx={r} cy={r} r={r} fill={rim} />
      <Circle cx={r} cy={r} r={r * 0.8} fill="none" stroke={line} strokeWidth={2} />
      <Circle cx={r} cy={r} r={r * 0.72} fill={well} />
      <Circle cx={r} cy={r} r={r * 0.64} fill="none" stroke={line} strokeWidth={1} strokeDasharray="2 6" />
    </Svg>
  );
}

/** Stacked plates, seen from the side, one per count (capped). */
export function Stack({ count, width, color: c, gap = 10 }: { count: number; width: number; color: string; gap?: number }) {
  const n = Math.min(count, 12);
  const h = 10;
  const total = n * (h + gap);
  return (
    <Svg width={width} height={total}>
      {Array.from({ length: n }, (_, k) => {
        const inset = (k % 2) * 6 + 4;
        return <Rect key={k} x={inset} y={total - (k + 1) * (h + gap) + gap} width={width - inset * 2} height={h} rx={h / 2} fill={c} />;
      })}
    </Svg>
  );
}

/** A loose hand-drawn swirl, like a sauce drizzle. */
export function Swirl({ width, color: c, flip }: { width: number; color: string; flip?: boolean }) {
  const h = width * 0.32;
  return (
    <Svg width={width} height={h} viewBox="0 0 300 96" style={flip ? { transform: [{ scaleX: -1 }] } : undefined}>
      <Path
        d="M4 70 C 40 10, 90 10, 96 46 C 102 84, 54 86, 62 54 C 70 20, 140 18, 168 50 C 190 76, 230 80, 250 40 C 262 16, 290 18, 296 30"
        fill="none"
        stroke={c}
        strokeWidth={3}
        strokeLinecap="round"
      />
    </Svg>
  );
}

/** A striped napkin with a wavy top edge, sitting at the bottom of a card. */
export function Napkin({ width, height, stripe, ground }: { width: number; height: number; stripe: string; ground: string }) {
  const w = width;
  const h = height;
  const top = `M0 ${h * 0.45} C ${w * 0.2} ${h * 0.05}, ${w * 0.35} ${h * 0.05}, ${w * 0.5} ${h * 0.35} S ${w * 0.8} ${h * 0.7}, ${w} ${h * 0.15} L ${w} ${h} L 0 ${h} Z`;
  const lines = [];
  for (let x = -h; x < w + h; x += 18) lines.push(<Line key={x} x1={x} y1={h} x2={x + h} y2={0} stroke={stripe} strokeWidth={8} />);
  return (
    <Svg width={w} height={h}>
      <Defs>
        <ClipPath id="napkin">
          <Path d={top} />
        </ClipPath>
      </Defs>
      <Path d={top} fill={ground} />
      <G clipPath="url(#napkin)">{lines}</G>
      <Path d={top} fill="none" stroke={stripe} strokeWidth={3} />
    </Svg>
  );
}

/** A ruler of tick marks with one marked point, for money per visit. */
export function Ticks({ width, height, color: c, mark, at }: { width: number; height: number; color: string; mark: string; at: number }) {
  const n = 41;
  const step = width / (n - 1);
  const pos = Math.max(0, Math.min(1, at)) * width;
  return (
    <Svg width={width} height={height}>
      {Array.from({ length: n }, (_, k) => {
        const long = k % 5 === 0;
        return <Line key={k} x1={k * step} x2={k * step} y1={long ? 0 : height * 0.3} y2={long ? height : height * 0.7} stroke={c} strokeWidth={long ? 2 : 1} />;
      })}
      <Rect x={pos - 3} y={0} width={6} height={height} rx={3} fill={mark} />
    </Svg>
  );
}
