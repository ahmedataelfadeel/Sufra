import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, PAD, radius, space } from '../theme';
import { Icon } from './Icon';
import { Pin, PinCard } from './PinCard';
import { T, Tap } from './ui';

// react-native-maps has no web build, and this preview can't load map tiles, so the web map is
// drawn here: a real lat/lng projection you can drag to pan and zoom with the buttons or the
// mouse wheel. Pins open a preview card. Phones use the native map.
const MAX_PINS = 120;
const MIN_SPAN = 0.01;
const MAX_SPAN = 2.5;

export function PlacesMap({ places, center = CAMPUS }: { places: Restaurant[]; center?: { lat: number; lng: number } }) {
  const { stats } = useStore();
  const [size, setSize] = useState({ w: 390, h: 520 });
  const [view, setView] = useState({ lat: center.lat, lng: center.lng, span: 0.18 }); // span = degrees of longitude across
  const [picked, setPicked] = useState<Restaurant | null>(null);
  useEffect(() => {
    setView({ lat: center.lat, lng: center.lng, span: 0.18 });
    setPicked(null);
  }, [center.lat, center.lng]);

  // Degrees per pixel (latitude shrinks with cos(lat) so distances look right).
  const k = Math.cos((view.lat * Math.PI) / 180);
  const dLng = view.span / size.w;
  const dLat = dLng * k;
  const x = (lng: number) => size.w / 2 + (lng - view.lng) / dLng;
  const y = (lat: number) => size.h / 2 - (lat - view.lat) / dLat;

  const start = useRef(view);
  const pan = useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) + Math.abs(g.dy) > 4,
        onPanResponderGrant: () => {
          start.current = viewRef.current;
        },
        onPanResponderMove: (_, g) => {
          const s = start.current;
          const dl = s.span / sizeRef.current.w;
          setView({ ...s, lng: s.lng - g.dx * dl, lat: s.lat + g.dy * dl * Math.cos((s.lat * Math.PI) / 180) });
        },
      }),
    [],
  );
  const viewRef = useRef(view);
  viewRef.current = view;
  const sizeRef = useRef(size);
  sizeRef.current = size;

  const zoom = (f: number) => setView((v) => ({ ...v, span: Math.min(MAX_SPAN, Math.max(MIN_SPAN, v.span * f)) }));
  const box = useRef<unknown>(null);
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? 1.15 : 1 / 1.15);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const inView = places.filter((p) => {
    const px = x(p.lng);
    const py = y(p.lat);
    return px > -20 && px < size.w + 20 && py > -20 && py < size.h + 20;
  });
  const pins = inView.slice(0, MAX_PINS);

  // A street grid that moves and scales with the view, so panning reads as a map.
  const step = 0.01 / dLng; // px per 0.01°
  const lines = useMemo(() => {
    const out: { d: string; w: number }[] = [];
    if (step < 6) return out;
    const lng0 = Math.floor((view.lng - view.span) / 0.01) * 0.01;
    for (let i = 0; i < 400; i++) {
      const lng = lng0 + i * 0.01;
      const px = x(lng);
      if (px > size.w) break;
      if (px >= 0) out.push({ d: `M${px} 0V${size.h}`, w: Math.round(lng * 100) % 5 === 0 ? 5 : 1.5 });
    }
    const lat0 = Math.floor((view.lat - view.span) / 0.01) * 0.01;
    for (let i = 0; i < 400; i++) {
      const lat = lat0 + i * 0.01;
      const py = y(lat);
      if (py < 0) break;
      if (py <= size.h) out.push({ d: `M0 ${py}H${size.w}`, w: Math.round(lat * 100) % 5 === 0 ? 5 : 1.5 });
    }
    return out;
  }, [view, size, step]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <View
      ref={box as never}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: '#F3F3F3', cursor: 'grab' } as object}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      {...pan.panHandlers}
    >
      <Svg width={size.w} height={size.h} style={{ position: 'absolute' }}>
        {lines.map((l, i) => (
          <Path key={i} d={l.d} stroke={l.w > 2 ? '#E2E2E2' : '#EAEAEA'} strokeWidth={l.w} />
        ))}
        <Circle cx={x(center.lng)} cy={y(center.lat)} r={7} fill={color.ink} stroke={color.white} strokeWidth={2.5} />
      </Svg>

      {pins.map((p) => {
        const st = stats(p.id);
        const active = picked?.id === p.id;
        const s = st.count ? 34 : 14;
        return (
          <Tap key={p.id} onPress={() => setPicked(p)} accessibilityLabel={`${p.name}${st.count ? `, ${st.avg.toFixed(1)}` : ''}`} hitSlop={8} style={{ position: 'absolute', left: x(p.lng) - s / 2, top: y(p.lat) - s / 2, zIndex: active ? 2 : 1 }}>
            <Pin score={st.count ? st.avg : undefined} active={active} />
          </Tap>
        );
      })}

      {/* controls */}
      <View style={{ position: 'absolute', right: PAD, top: PAD, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.white, overflow: 'hidden' }}>
        <Ctl label="Zoom in" onPress={() => zoom(1 / 1.6)}><T style={{ fontFamily: font.bold, fontSize: 20 }}>+</T></Ctl>
        <View style={{ height: 1, backgroundColor: color.line }} />
        <Ctl label="Zoom out" onPress={() => zoom(1.6)}><T style={{ fontFamily: font.bold, fontSize: 20 }}>−</T></Ctl>
        <View style={{ height: 1, backgroundColor: color.line }} />
        <Ctl label="Back to center" onPress={() => setView({ lat: center.lat, lng: center.lng, span: 0.18 })}><Icon name="navigate" size={17} color={color.ink} /></Ctl>
      </View>

      {inView.length > MAX_PINS && (
        <View style={{ position: 'absolute', top: PAD, left: PAD, backgroundColor: color.ink, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill }}>
          <T style={{ fontFamily: font.medium, fontSize: 12, color: color.white }}>Showing {MAX_PINS} of {inView.length}. Zoom in for more.</T>
        </View>
      )}
      {inView.length === 0 && (
        <View style={{ position: 'absolute', top: PAD, left: PAD, backgroundColor: color.white, borderWidth: 1, borderColor: color.lineStrong, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill }}>
          <T style={{ fontSize: 12 }}>No places here. Zoom out or drag the map.</T>
        </View>
      )}

      {picked && <PinCard place={picked} onClose={() => setPicked(null)} />}
    </View>
  );
}

function Ctl({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Tap onPress={onPress} accessibilityLabel={label} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      {children}
    </Tap>
  );
}
