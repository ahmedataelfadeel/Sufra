import Svg, { Circle, Path } from 'react-native-svg';

import { color } from '../theme';

// A small, consistent icon set drawn for Sufra: 24px grid, 1.75 stroke,
// rounded joins. Kept in one file so the whole set can be tuned together.

export type IconName =
  | 'feed' | 'search' | 'plus' | 'lists' | 'person' | 'heart' | 'heartFill' | 'comment'
  | 'bookmark' | 'bookmarkFill' | 'check' | 'x' | 'pin' | 'chevronRight' | 'chevronLeft'
  | 'map' | 'list' | 'camera' | 'seal' | 'shield' | 'close' | 'send' | 'trophy' | 'star' | 'bell' | 'home' | 'menu' | 'trend' | 'navigate' | 'clock' | 'share' | 'sliders' | 'hash' | 'cash' | 'homeFill' | 'more' | 'arrowLeft' | 'arrowRight' | 'refresh' | 'navigateFill' | 'gear' | 'chevronDown' | 'grid' | 'people' | 'moon' | 'info' | 'personPlus' | 'lock';

type Props = { name: IconName; size?: number; color?: string; strokeWidth?: number };

export function Icon({ name, size = 22, color: c = color.ink, strokeWidth = 1.75 }: Props) {
  const p = { stroke: c, strokeWidth, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24">
      {render(name, p, c)}
    </Svg>
  );
}

function render(name: IconName, p: object, c: string) {
  switch (name) {
    case 'feed':
      // a table spread seen from above: plate + two dishes
      return (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Circle cx={12} cy={12} r={4} {...p} />
        </>
      );
    case 'clock':
      return (
        <>
          <Circle cx={12} cy={12} r={8.5} {...p} />
          <Path d="M12 7.5V12l3 2" {...p} />
        </>
      );
    case 'share':
      return <Path d="M12 15V4M8 7.5 12 4l4 3.5M6 11v7.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V11" {...p} />;
    case 'sliders':
      return <Path d="M4 7h10M18 7h2M4 17h4M12 17h8M16 5v4M10 15v4" {...p} />;
    case 'hash':
      return <Path d="M9 4 7 20M17 4l-2 16M4.5 9h15M4 15h15" {...p} />;
    case 'menu':
      return <Path d="M4 7h16M4 12h16M4 17h16" {...p} />;
    case 'trend':
      return <Path d="M3.5 16.5 9 11l4 4 7.5-7.5M15 7.5h5.5V13" {...p} />;
    case 'navigate':
      return <Path d="M20 4 4 10.5l7 2.5 2.5 7z" {...p} />;
    case 'home':
      return <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" {...p} />;
    case 'bell':
      return (
        <>
          <Path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z" {...p} />
          <Path d="M10 20.5a2.2 2.2 0 0 0 4 0" {...p} />
        </>
      );
    case 'search':
      return (
        <>
          <Circle cx={10.5} cy={10.5} r={6.5} {...p} />
          <Path d="M15.5 15.5L20 20" {...p} />
        </>
      );
    case 'plus':
      return <Path d="M12 5v14M5 12h14" {...p} />;
    case 'lists':
      return <Path d="M8 6.5h12M8 12h12M8 17.5h8M4 6.5h.01M4 12h.01M4 17.5h.01" {...p} />;
    case 'person':
      return (
        <>
          <Circle cx={12} cy={8.5} r={4} {...p} />
          <Path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" {...p} />
        </>
      );
    case 'heart':
      return <Path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z" {...p} />;
    case 'heartFill':
      return <Path d="M12 19.5s-7.5-4.6-7.5-10A4.2 4.2 0 0 1 12 7a4.2 4.2 0 0 1 7.5 2.5c0 5.4-7.5 10-7.5 10z" {...p} fill={c} />;
    case 'comment':
      return <Path d="M5 18.5V7.5A2.5 2.5 0 0 1 7.5 5h9A2.5 2.5 0 0 1 19 7.5v6a2.5 2.5 0 0 1-2.5 2.5H9l-4 2.5z" {...p} />;
    case 'bookmark':
      return <Path d="M7 4.5h10v15l-5-3.5-5 3.5z" {...p} />;
    case 'bookmarkFill':
      return <Path d="M7 4.5h10v15l-5-3.5-5 3.5z" {...p} fill={c} />;
    case 'check':
      return <Path d="M5 12.5l4.5 4.5L19 7.5" {...p} />;
    case 'x':
    case 'close':
      return <Path d="M6.5 6.5l11 11M17.5 6.5l-11 11" {...p} />;
    case 'pin':
      return (
        <>
          <Path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z" {...p} />
          <Circle cx={12} cy={10} r={2.2} {...p} />
        </>
      );
    case 'chevronRight':
      return <Path d="M9.5 5.5L16 12l-6.5 6.5" {...p} />;
    case 'chevronLeft':
      return <Path d="M14.5 5.5L8 12l6.5 6.5" {...p} />;
    case 'map':
      return <Path d="M3.5 6.5l5.5-2 6 2 5.5-2v13l-5.5 2-6-2-5.5 2zM9 4.5v13M15 6.5v13" {...p} />;
    case 'list':
      return <Path d="M4 7h16M4 12h16M4 17h16" {...p} />;
    case 'camera':
      return (
        <>
          <Path d="M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.5-2h5L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" {...p} />
          <Circle cx={12} cy={12.5} r={3.3} {...p} />
        </>
      );
    case 'seal':
      // certification rosette
      return (
        <>
          <Path d="M12 3l2 1.6 2.5-.3.9 2.4 2.3 1.1-.4 2.5L20.5 12l-1.2 1.7.4 2.5-2.3 1.1-.9 2.4-2.5-.3L12 21l-2-1.6-2.5.3-.9-2.4-2.3-1.1.4-2.5L3.5 12l1.2-1.7-.4-2.5 2.3-1.1.9-2.4 2.5.3z" {...p} />
          <Path d="M8.8 12.2l2.2 2.2 4.2-4.4" {...p} />
        </>
      );
    case 'shield':
      return (
        <>
          <Path d="M12 3.5l7 2.5v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z" {...p} />
          <Path d="M9 12l2 2 4-4" {...p} />
        </>
      );
    case 'send':
      return <Path d="M4.5 12L19.5 5l-4 14-3.5-5.5zM12 13.5l7.5-8.5" {...p} />;
    case 'trophy':
      return <Path d="M8 4.5h8v4a4 4 0 0 1-8 0zM8 6.5H5a3 3 0 0 0 3 3.5M16 6.5h3a3 3 0 0 1-3 3.5M12 12.5v3.5M8.5 19.5h7M10 16h4l.5 3.5h-5z" {...p} />;
    case 'cash':
      return (
        <>
          <Path d="M3.5 7h17v10h-17z" {...p} />
          <Circle cx={12} cy={12} r={2.4} {...p} />
          <Path d="M6.5 10v4M17.5 10v4" {...p} />
        </>
      );
    case 'homeFill':
      return <Path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-6h-5v6H5a1 1 0 0 1-1-1z" {...p} fill={c} />;
    case 'more':
      return (
        <>
          <Circle cx={5.5} cy={12} r={1.6} fill={c} />
          <Circle cx={12} cy={12} r={1.6} fill={c} />
          <Circle cx={18.5} cy={12} r={1.6} fill={c} />
        </>
      );
    case 'arrowLeft':
      return <Path d="M19.5 12h-15M10.5 6l-6 6 6 6" {...p} />;
    case 'arrowRight':
      return <Path d="M4.5 12h15M13.5 6l6 6-6 6" {...p} />;
    case 'refresh':
      return <Path d="M19 12a7 7 0 1 1-2.05-4.95M19 4.5v4h-4" {...p} />;
    case 'navigateFill':
      return <Path d="M20 4 4 10.5l7 2.5 2.5 7z" {...p} fill={c} />;
    case 'chevronDown':
      return <Path d="M6 9.5l6 6 6-6" {...p} />;
    case 'grid':
      return <Path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" {...p} />;
    case 'gear':
      return (
        <>
          <Circle cx={12} cy={12} r={3} {...p} />
          <Path d="M12 2.8v2.4M12 18.8v2.4M2.8 12h2.4M18.8 12h2.4M5.5 5.5l1.7 1.7M16.8 16.8l1.7 1.7M5.5 18.5l1.7-1.7M16.8 7.2l1.7-1.7" {...p} />
          <Circle cx={12} cy={12} r={6.6} {...p} />
        </>
      );
    case 'people':
      return <Path d="M9 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 19.5c.6-3.3 3.2-5.5 6.5-5.5s5.9 2.2 6.5 5.5M15.5 4.8a3.4 3.4 0 0 1 0 6.4M18 14.4c1.9.8 3.2 2.6 3.5 5.1" {...p} />;
    case 'lock':
      return <Path d="M6 10.5h12v10H6zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3" {...p} />;
    case 'moon':
      return <Path d="M19.5 14.5A8 8 0 0 1 9.5 4.5a8 8 0 1 0 10 10z" {...p} />;
    case 'info':
      return (
        <>
          <Circle cx={12} cy={12} r={9} {...p} />
          <Path d="M12 11v5.5M12 7.6v.2" {...p} />
        </>
      );
    case 'personPlus':
      return <Path d="M10 11.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3.5 19.5c.6-3.3 3.2-5.5 6.5-5.5 1.6 0 3 .5 4.1 1.4M18.5 13v6M15.5 16h6" {...p} />;
    case 'star':
      return <Path d="M12 4l2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z" {...p} />;
  }
}
