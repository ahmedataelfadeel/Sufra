import { Image } from 'expo-image';
import { useEffect, useMemo, useRef, useState } from 'react';
import { PanResponder, View, type LayoutChangeEvent } from 'react-native';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font } from '../theme';
import { Icon } from './Icon';
import { ClusterPin, Pin } from './PinCard';
import { T, Tap } from './ui';

// react-native-maps has no web build, so the web map draws OpenStreetMap tiles itself (Web
// Mercator, like every slippy map), warmed slightly to sit with Sufra's ivory. Drag to pan,
// wheel or buttons to zoom. Phones use the native map. Production should point TILE_URL at a
// tile provider with a key; the public OSM servers are for light use only.
const TILE_URL = (z: number, x: number, y: number) => `https://tile.openstreetmap.org/${z}/${x}/${y}.png`;
const MIN_Z = 3;
const MAX_Z = 18;
const TILE = 256;
const CELL = 52; // markers closer than this (px) are grouped

const worldX = (lng: number, z: number) => ((lng + 180) / 360) * TILE * 2 ** z;
const worldY = (lat: number, z: number) => {
  const s = Math.sin((lat * Math.PI) / 180);
  return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * TILE * 2 ** z;
};
const lngAt = (x: number, z: number) => (x / (TILE * 2 ** z)) * 360 - 180;
const latAt = (y: number, z: number) => (180 / Math.PI) * Math.atan(Math.sinh(Math.PI - (2 * Math.PI * y) / (TILE * 2 ** z)));

type V = { lat: number; lng: number; z: number };
export type MapProps = {
  places: Restaurant[];
  center?: { lat: number; lng: number };
  you?: { lat: number; lng: number };
  selectedId?: string | null;
  onSelect: (id: string | null) => void;
  /** Called with the map's centre when someone taps "Search this area". */
  onSearchArea: (c: { lat: number; lng: number }) => void;
  /** Space the bottom sheet covers, so the locate button sits above it. */
  bottomInset?: number;
};

export function PlacesMap({ places, center = CAMPUS, you, selectedId, onSelect, onSearchArea, bottomInset = 0 }: MapProps) {
  const { stats } = useStore();
  const near = !!you && Math.abs(you.lat - center.lat) < 1e-6 && Math.abs(you.lng - center.lng) < 1e-6;
  const startZ = near ? 13 : 12;
  const [size, setSize] = useState({ w: 390, h: 520 });
  const [view, setView] = useState<V>({ lat: center.lat, lng: center.lng, z: startZ });
  const [moved, setMoved] = useState(false);
  useEffect(() => {
    setView((v) => ({ lat: center.lat, lng: center.lng, z: v.lat === center.lat && v.lng === center.lng ? v.z : startZ }));
    setMoved(false);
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
          setView({ z: s.z, lng: lngAt(worldX(s.lng, s.z) - g.dx, s.z), lat: latAt(worldY(s.lat, s.z) - g.dy, s.z) });
          setMoved(true);
        },
      }),
    [],
  );

  const zoom = (d: number, at?: { lat: number; lng: number }) => {
    setView((v) => ({ ...(at ?? v), z: Math.min(MAX_Z, Math.max(MIN_Z, v.z + d)) }));
    setMoved(true);
  };
  const box = useRef<unknown>(null);
  useEffect(() => {
    const el = box.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setView((v) => ({ ...v, z: Math.min(MAX_Z, Math.max(MIN_Z, v.z + (e.deltaY > 0 ? -0.25 : 0.25))) }));
      setMoved(true);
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
    for (let tx = x0; tx <= x1; tx++)
      tiles.push({ key: `${tz}/${tx}/${ty}`, uri: TILE_URL(tz, ((tx % n) + n) % n, ty), left: size.w / 2 + (tx * TILE - tcx) * scale, top: size.h / 2 + (ty * TILE - tcy) * scale });

  // Group markers that would overlap; the selected place always keeps its own marker.
  const groups = useMemo(() => {
    const cells = new Map<string, { px: number; py: number; items: Restaurant[] }>();
    for (const p of places) {
      const px = x(p.lng);
      const py = y(p.lat);
      if (px < -40 || px > size.w + 40 || py < -40 || py > size.h + 40 || p.id === selectedId) continue;
      const key = view.z >= 16 ? p.id : `${Math.floor(px / CELL)}:${Math.floor(py / CELL)}`;
      const g = cells.get(key);
      if (g) {
        g.items.push(p);
        g.px = (g.px * (g.items.length - 1) + px) / g.items.length;
        g.py = (g.py * (g.items.length - 1) + py) / g.items.length;
      } else cells.set(key, { px, py, items: [p] });
    }
    return [...cells.values()];
  }, [places, view, size, selectedId]); // eslint-disable-line react-hooks/exhaustive-deps
  const selected = selectedId ? places.find((p) => p.id === selectedId) : undefined;

  const marker = (p: Restaurant, active: boolean, px: number, py: number) => {
    const st = stats(p.id);
    const rated = st.count > 0;
    return (
      <Tap
        key={p.id}
        onPress={() => onSelect(p.id)}
        accessibilityLabel={`${p.name}${rated ? `, community rating ${st.avg.toFixed(1)}` : ', no ratings yet'}${active ? ', selected' : ''}`}
        style={{ position: 'absolute', left: px - 28, top: rated ? py - 40 : py - 22, width: 56, height: 44, alignItems: 'center', justifyContent: rated ? 'flex-start' : 'center', zIndex: active ? 4 : 2 }}
      >
        <Pin score={rated ? st.avg : undefined} active={active} />
      </Tap>
    );
  };

  return (
    <View
      ref={box as never}
      style={{ flex: 1, overflow: 'hidden', backgroundColor: '#F1ECE2', cursor: 'grab' } as object}
      onLayout={(e: LayoutChangeEvent) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}
      {...pan.panHandlers}
    >
      {tiles.map((t) => (
        <Image
          key={t.key}
          source={{ uri: t.uri }}
          style={{ position: 'absolute', left: t.left, top: t.top, width: ts + 0.5, height: ts + 0.5, filter: 'sepia(0.18) saturate(0.7) brightness(1.03)' } as object}
          contentFit="fill"
          transition={120}
          accessible={false}
        />
      ))}

      {groups.map((g) =>
        g.items.length === 1 ? (
          marker(g.items[0], false, g.px, g.py)
        ) : (
          <Tap
            key={g.items[0].id + g.items.length}
            onPress={() => zoom(2, { lat: latAt(cy + g.py - size.h / 2, view.z), lng: lngAt(cx + g.px - size.w / 2, view.z) })}
            accessibilityLabel={`${g.items.length} places here. Zoom in`}
            style={{ position: 'absolute', left: g.px - 23, top: g.py - 23, width: 46, height: 46, alignItems: 'center', justifyContent: 'center', zIndex: 3 }}
          >
            <ClusterPin count={g.items.length} />
          </Tap>
        ),
      )}
      {selected && marker(selected, true, x(selected.lng), y(selected.lat))}

      {you && (
        <View pointerEvents="none" accessibilityLabel="You are here" style={{ position: 'absolute', left: x(you.lng) - 24, top: y(you.lat) - 24, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', zIndex: 5 }}>
          <View style={{ position: 'absolute', width: 48, height: 48, borderRadius: 24, backgroundColor: 'rgba(42,111,230,0.16)' }} />
          <View style={{ width: 18, height: 18, borderRadius: 9, backgroundColor: '#2A6FE6', borderWidth: 3, borderColor: color.white, boxShadow: '0 1px 4px rgba(0,0,0,0.35)' } as object} />
        </View>
      )}

      {moved && (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center', zIndex: 6 }}>
          <Tap
            haptic
            onPress={() => {
              onSearchArea({ lat: view.lat, lng: view.lng });
              setMoved(false);
            }}
            accessibilityLabel="Search this area"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.paper, borderWidth: 1, borderColor: color.lineStrong, boxShadow: '0 2px 8px rgba(0,0,0,0.12)' } as object}
          >
            <Icon name="refresh" size={17} color={color.maroon} strokeWidth={2} />
            <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Search this area</T>
          </Tap>
        </View>
      )}

      <Tap
        onPress={() => {
          const c = you ?? center;
          setView({ lat: c.lat, lng: c.lng, z: you ? 14 : startZ });
          setMoved(false);
          if (you) onSearchArea(you);
        }}
        accessibilityLabel={you ? 'Center on my location' : 'Back to the search area'}
        style={{ position: 'absolute', right: 16, bottom: bottomInset + 16, width: 48, height: 48, borderRadius: 24, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center', boxShadow: '0 2px 8px rgba(0,0,0,0.16)', zIndex: 6 } as object}
      >
        <Icon name="navigateFill" size={20} color={color.ink} />
      </Tap>

      <View style={{ position: 'absolute', right: 16, top: 64, borderRadius: 10, backgroundColor: color.paper, overflow: 'hidden', boxShadow: '0 1px 6px rgba(0,0,0,0.12)', zIndex: 6 } as object}>
        <Tap onPress={() => zoom(1)} accessibilityLabel="Zoom in" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: font.bold, fontSize: 20 }}>+</T>
        </Tap>
        <View style={{ height: 1, backgroundColor: color.line }} />
        <Tap onPress={() => zoom(-1)} accessibilityLabel="Zoom out" style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <T style={{ fontFamily: font.bold, fontSize: 20 }}>−</T>
        </Tap>
      </View>

      <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: bottomInset, backgroundColor: 'rgba(252,250,246,0.85)', paddingHorizontal: 5, paddingVertical: 1 }}>
        <T style={{ fontSize: 10, color: '#333' }}>© OpenStreetMap contributors</T>
      </View>
    </View>
  );
}
