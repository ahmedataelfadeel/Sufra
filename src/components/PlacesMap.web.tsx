import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, PAD, radius, space } from '../theme';
import { Icon } from './Icon';
import { Pin, PinCard } from './PinCard';
import { T, Tap } from './ui';

// react-native-maps has no web build, so the web map draws OpenStreetMap tiles itself (Web
// Mercator, the same projection every slippy map uses). Drag to pan, wheel or buttons to zoom.
// Phones use the native map. Production should point TILE_URL at a paid tile provider; the
// public OSM servers are for light use only.
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const MAX_PINS = 120;
const MIN_Z = 3;
const MAX_Z = 18;
const TILE = 256;

const worldX = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const worldY = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z;
};
const lngAt = (x: number, z: number) => (x / (TILE * 2 ** z)) * 360 - 180;
const latAt = (y: number, z: number) => {
  const n = Math.PI - (2 * Math.PI * y) / (TILE * 2 ** z);
  return (180 / Math.PI) * Math.atan(Math.sinh(n));
};

type V = { lat: number; lng: number; z: number };

export function PlacesMap({ places, center = CAMPUS, you }: { places: Restaurant[]; center?: { lat: number; lng: number }; you?: { lat: number; lng: number } }) {
  const { stats } = useStore();
  const near = !!you && you.lat === center.lat && you.lng === center.lng;
  const startZ = near ? 14 : 11;
  const [size, setSize] = useState({ w: 390, h: 520 });
  const [view, setView] = useState<V>({ lat: center.lat, lng: center.lng, z: startZ });
  const [picked, setPicked] = useState<Restaurant | null>(null);
  useEffect(() => {
    setView({ lat: center.lat, lng: center.lng, z: startZ });
    setPicked(null);
  }, [center.lat, center.lng, startZ]);

  const cx = worldX(view.lng, view.z);
  const cy = worldY(view.lat, view.z);
  const x = (lng: number) => size.w / 2 + worldX(lng, view.z) - cx;
  const y = (lat: number) => size.h / 2 + worldY(lat, view.z) - cy;

  const viewRef = useRef(view);
  viewRef.current = view;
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
          const px = worldX(s.lng, s.z) - g.dx;
          const py = worldY(s.lat, s.z) - g.dy;
          setView({ z: s.z, lng: lngAt(px, s.z), lat: latAt(py, s.z) });
        },
      }),
    [],
  );

  const zoom = (d: number) => setView((v) => ({ ...v, z: Math.min(MAX_Z, Math.max(MIN_Z, v.z + d)) }));
  const box = useRef<unknown>(null);
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      zoom(e.deltaY > 0 ? -0.25 : 0.25);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  // Tiles at the nearest whole zoom, scaled to the current fractional zoom.
  const tz = Math.round(view.z);
  const scale = 2 ** (view.z - tz);
  const ts = TILE * scale;
  const tcx = worldX(view.lng, tz);
  const tcy = worldY(view.lat, tz);
  const n = 2 ** tz;
  const tiles: { key: string; uri: string; left: number; top: number }[] = [];
  const x0 = Math.floor((tcx - size.w / 2 / scale) / TILE);
  const x1 = Math.floor((tcx + size.w / 2 / scale) / TILE);
  const y0 = Math.max(0, Math.floor((tcy - size.h / 2 / scale) / TILE));
  const y1 = Math.min(n - 1, Math.floor((tcy + size.h / 2 / scale) / TILE));
  for (let ty = y0; ty <= y1; ty++)
    for (let tx = x0; tx <= x1; tx++) {
      const wx = ((tx % n) + n) % n;
      tiles.push({ key: `${tz}/${tx}/${ty}`, uri: TILE_URL(tz, wx, ty), left: size.w / 2 + (tx * TILE - tcx) * scale, top: size.h / 2 + (ty * TILE - tcy) * scale });
    }

  const inView = places.filter((p) => {
    const px = x(p.lng);
    const py = y(p.lat);
    return px > -20 && px < size.w + 20 && py > -20 && py < size.h + 20;
  });
  const pins = inView.slice(0, MAX_PINS);

  return (
    <View
      ref={box as never}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: '#EDE8DF', cursor: 'grab' } as object}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      {...pan.panHandlers}
    >
      {tiles.map((t) => (
        <Image key={t.key} source={{ uri: t.uri }} style={{ position: 'absolute', left: t.left, top: t.top, width: ts + 0.5, height: ts + 0.5 }} contentFit="fill" transition={120} accessible={false} />
      ))}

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

      {you && (
        <View pointerEvents="none" accessibilityLabel="You are here" style={{ position: 'absolute', left: x(you.lng) - 22, top: y(you.lat) - 22, width: 44, height: 44, alignItems: 'center', justifyContent: 'center', zIndex: 3 }}>
          <View style={{ position: 'absolute', width: 44, height: 44, borderRadius: 22, backgroundColor: 'rgba(37,110,230,0.16)' }} />
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#2A6FE6', borderWidth: 3, borderColor: color.white, boxShadow: '0 1px 4px rgba(0,0,0,0.35)' } as object} />
        </View>
      )}

      {/* controls */}
      <View style={{ position: 'absolute', right: PAD, top: PAD, borderRadius: radius.md, borderWidth: 1, borderColor: color.lineStrong, backgroundColor: color.paper, overflow: 'hidden' }}>
        <Ctl label="Zoom in" onPress={() => zoom(1)}><T style={{ fontFamily: font.bold, fontSize: 20 }}>+</T></Ctl>
        <View style={{ height: 1, backgroundColor: color.line }} />
        <Ctl label="Zoom out" onPress={() => zoom(-1)}><T style={{ fontFamily: font.bold, fontSize: 20 }}>−</T></Ctl>
        <View style={{ height: 1, backgroundColor: color.line }} />
        <Ctl label={you ? 'Back to my location' : 'Back to center'} onPress={() => setView({ lat: (you ?? center).lat, lng: (you ?? center).lng, z: you ? 14 : startZ })}>
          <Icon name="navigate" size={17} color={you ? '#2A6FE6' : color.ink} />
        </Ctl>
      </View>

      {inView.length > MAX_PINS && (
        <View style={{ position: 'absolute', top: PAD, left: PAD, backgroundColor: color.ink, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill }}>
          <T style={{ fontFamily: font.medium, fontSize: 12, color: color.white }}>Showing {MAX_PINS} of {inView.length}. Zoom in for more.</T>
        </View>
      )}
      {inView.length === 0 && (
        <View style={{ position: 'absolute', top: PAD, left: PAD, backgroundColor: color.paper, borderWidth: 1, borderColor: color.lineStrong, paddingHorizontal: space.md, paddingVertical: 6, borderRadius: radius.pill }}>
          <T style={{ fontSize: 12 }}>No halal spots in view. Zoom out or drag the map.</T>
        </View>
      )}

      <View pointerEvents="none" style={{ position: 'absolute', right: 0, bottom: 0, backgroundColor: 'rgba(255,255,255,0.8)', paddingHorizontal: 5, paddingVertical: 1 }}>
        <T style={{ fontSize: 10, color: '#333' }}>© OpenStreetMap contributors</T>
      </View>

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
