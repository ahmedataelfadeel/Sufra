// A dinner plate drawn with light and depth: a glazed rim lit from the top left, a bevel
// into the well, the meal photo with a soft inner shadow, and a shadow cast on the table.
// `tilt` lays the plate back as if seen across a table; 0 is straight down from above.
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, RadialGradient, Stop } from 'react-native-svg';

import { Photo } from './ui';

const PHOTO_BG = '#EAE7E4';

export function Plate3D({ size, uri, alt, tilt = 0, lift = 0 }: { size: number; uri?: string; alt: string; tilt?: number; lift?: number }) {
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
      <View style={{ width: size, height: size, transform: [{ perspective: size * 4 }, { rotateX: `${tilt}deg` }] }}>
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
          <Circle cx={r} cy={r} r={well} fill={PHOTO_BG} />
        </Svg>
        <View style={{ position: 'absolute', left: r - well, top: r - well, width: well * 2, height: well * 2, borderRadius: well, overflow: 'hidden', backgroundColor: PHOTO_BG }}>
          {uri ? <Photo uri={uri} width={well * 2} height={well * 2} alt={alt} /> : null}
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
      </View>
    </View>
  );
}

function arc(cx: number, cy: number, rad: number, fromDeg: number, toDeg: number) {
  const p = (d: number) => {
    const a = (d * Math.PI) / 180;
    return `${cx + rad * Math.cos(a)} ${cy + rad * Math.sin(a)}`;
  };
  return `M ${p(fromDeg)} A ${rad} ${rad} 0 0 1 ${p(toDeg)}`;
}
