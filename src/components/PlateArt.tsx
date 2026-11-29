import Svg, { Circle, Ellipse, G, Path, Rect } from 'react-native-svg';

import type { Restaurant } from '../data/types';

// Stand-in artwork for restaurants without photos yet: a top-down plate on a
// tablecloth, with a simple line drawing of what the place is known for.
// Deliberately flat and quiet so real photos can drop in later.

const cloths = ['#E9D9C4', '#E6CFC6', '#DCE0CC', '#E8DDB8', '#D9D3C9', '#E4D2D9'];

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

export function PlateArt({ place, width, height }: { place: Restaurant; width: number; height: number }) {
  const h = hash(place.id);
  const cloth = cloths[h % cloths.length];
  const ink = '#7C2D1E';
  const gold = '#B9852B';
  const s = { stroke: ink, strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  const cx = 100;
  const cy = 60;
  const offset = (h % 40) - 20;

  return (
    <Svg width={width} height={height} viewBox="0 0 200 120" preserveAspectRatio="xMidYMid slice">
      <Rect width={200} height={120} fill={cloth} />
      {/* tablecloth weave */}
      <G opacity={0.18}>
        {Array.from({ length: 12 }, (_, i) => (
          <Path key={`v${i}`} d={`M${i * 18 + 4} 0V120`} stroke="#fff" strokeWidth={5} />
        ))}
        {Array.from({ length: 7 }, (_, i) => (
          <Path key={`h${i}`} d={`M0 ${i * 18 + 6}H200`} stroke="#fff" strokeWidth={5} />
        ))}
      </G>
      {/* side dish */}
      <Circle cx={cx + 62 + offset / 2} cy={cy - 28} r={16} fill="#FBF7F1" stroke="#00000014" />
      <Circle cx={cx + 62 + offset / 2} cy={cy - 28} r={9} fill={gold} opacity={0.35} />
      {/* main plate */}
      <Circle cx={cx + offset} cy={cy + 4} r={44} fill="#FBF7F1" stroke="#0000001A" />
      <Circle cx={cx + offset} cy={cy + 4} r={34} fill="none" stroke="#00000010" />
      <G transform={`translate(${cx + offset - 24}, ${cy - 20})`}>{motif(place.motif, s, gold)}</G>
      {/* cup */}
      <Circle cx={cx - 70 + offset / 3} cy={cy + 30} r={13} fill="#FBF7F1" stroke="#0000001A" />
      <Circle cx={cx - 70 + offset / 3} cy={cy + 30} r={8} fill="#8B5A3C" opacity={0.55} />
    </Svg>
  );
}

function motif(m: Restaurant['motif'], s: object, gold: string) {
  // All motifs live in a 48×48 box.
  switch (m) {
    case 'taco':
      return (
        <>
          <Path d="M4 34a20 20 0 0 1 40 0z" {...s} fill={gold} fillOpacity={0.25} />
          <Path d="M10 30c3-4 6-2 9-5s6-1 9-4 6 0 9-1" {...s} />
          <Path d="M14 34c2-3 5-1 7-3M28 32c2-2 4-1 6-2" {...s} />
        </>
      );
    case 'grill':
      return (
        <>
          <Path d="M4 14l40 20M4 22l40 20" {...s} />
          <Circle cx={14} cy={19} r={4} {...s} fill={gold} fillOpacity={0.3} />
          <Circle cx={24} cy={24} r={4} {...s} fill={gold} fillOpacity={0.3} />
          <Circle cx={34} cy={29} r={4} {...s} fill={gold} fillOpacity={0.3} />
        </>
      );
    case 'bowl':
      return (
        <>
          <Circle cx={24} cy={24} r={18} {...s} />
          <Path d="M12 22c4-3 8 1 12-2s8 2 12-1" {...s} />
          <Path d="M14 30c3-2 7 1 10-1s7 1 10-1" {...s} />
          <Circle cx={20} cy={15} r={2} fill={gold} />
          <Circle cx={30} cy={16} r={1.6} fill={gold} />
        </>
      );
    case 'flatbread':
      return (
        <>
          <Circle cx={24} cy={24} r={19} {...s} fill={gold} fillOpacity={0.18} />
          {[[16, 18], [28, 15], [33, 27], [20, 31], [25, 23], [12, 26]].map(([x, y], i) => (
            <Circle key={i} cx={x} cy={y} r={1.4} fill="#5F6B3A" />
          ))}
        </>
      );
    case 'burger':
      return (
        <>
          <Path d="M8 22a16 12 0 0 1 32 0z" {...s} fill={gold} fillOpacity={0.3} />
          <Path d="M7 26h34M8 30c4 2 8-2 12 0s8-2 12 0 6-1 8 0" {...s} />
          <Path d="M9 34h30a2 2 0 0 1-2 4H11a2 2 0 0 1-2-4z" {...s} />
        </>
      );
    case 'sweet':
      return (
        <>
          <Path d="M8 16h32l-4 22H12z" {...s} fill={gold} fillOpacity={0.3} />
          <Path d="M10 22c4-2 7 2 11 0s7 2 11 0 5 1 6 0M12 28c4-2 6 2 10 0s6 2 10 0" {...s} />
          <Circle cx={18} cy={12} r={1.6} fill="#5F6B3A" />
          <Circle cx={27} cy={11} r={1.6} fill="#5F6B3A" />
        </>
      );
    case 'noodle':
      return (
        <>
          <Circle cx={24} cy={24} r={18} {...s} />
          <Path d="M10 20c6 6 10-6 16 0s10-6 14 0M10 26c6 6 10-6 16 0s10-6 14 0M12 32c5 4 9-4 14 0s8-4 12 0" {...s} />
          <Path d="M36 4l-10 22M42 6L30 26" {...s} />
        </>
      );
    case 'chicken':
      return (
        <>
          <Ellipse cx={20} cy={26} rx={12} ry={9} {...s} fill={gold} fillOpacity={0.3} />
          <Path d="M30 22l10-8M38 11l3 2-1 3" {...s} />
          <Path d="M13 24c2-1 3 1 5 0M18 29c2-1 3 1 5 0" {...s} />
        </>
      );
  }
}
