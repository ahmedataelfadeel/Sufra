import { useMemo, useRef, useState } from 'react';
import { View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font } from '../theme';
import { Icon } from './Icon';
import { ClusterPin, Pin } from './PinCard';
import type { MapProps } from './PlacesMap.web';
import { T, Tap } from './ui';

// Native map (Apple Maps on iOS, Google Maps on Android) with the same behaviour as the web
// map: community-score markers, grouping where markers would overlap, "Search this area",
// and a locate-me button above the sheet.
const GRID = 9; // markers are grouped into a GRID × GRID net over the visible region

export function PlacesMap({ places, center = { lat: 34.0224, lng: -118.2851 }, you, selectedId, onSelect, onSearchArea, bottomInset = 0 }: MapProps) {
  const { stats } = useStore();
  const near = !!you && Math.abs(you.lat - center.lat) < 1e-6 && Math.abs(you.lng - center.lng) < 1e-6;
  const span = near ? 0.06 : 0.12;
  const initial: Region = { latitude: center.lat, longitude: center.lng, latitudeDelta: span, longitudeDelta: span };
  const [region, setRegion] = useState<Region>(initial);
  const [moved, setMoved] = useState(false);
  const map = useRef<MapView>(null);

  const groups = useMemo(() => {
    const cellLat = region.latitudeDelta / GRID;
    const cellLng = region.longitudeDelta / GRID;
    const cells = new Map<string, Restaurant[]>();
    for (const p of places) {
      if (p.id === selectedId) continue;
      if (Math.abs(p.lat - region.latitude) > region.latitudeDelta * 0.6 || Math.abs(p.lng - region.longitude) > region.longitudeDelta * 0.6) continue;
      const key = region.latitudeDelta < 0.01 ? p.id : `${Math.floor(p.lat / cellLat)}:${Math.floor(p.lng / cellLng)}`;
      cells.set(key, [...(cells.get(key) ?? []), p]);
    }
    return [...cells.values()];
  }, [places, region, selectedId]);
  const selected = selectedId ? places.find((p) => p.id === selectedId) : undefined;

  const marker = (p: Restaurant, active: boolean) => {
    const st = stats(p.id);
    return (
      <Marker
        key={`${p.id}-${active ? 1 : 0}`}
        coordinate={{ latitude: p.lat, longitude: p.lng }}
        anchor={{ x: 0.5, y: st.count ? 1 : 0.5 }}
        onPress={(e) => {
          e.stopPropagation();
          onSelect(p.id);
        }}
        tracksViewChanges={false}
        zIndex={active ? 10 : 1}
        accessibilityLabel={`${p.name}${st.count ? `, community rating ${st.avg.toFixed(1)}` : ', no ratings yet'}`}
      >
        <Pin score={st.count > 0 ? st.avg : undefined} active={active} />
      </Marker>
    );
  };

  return (
    <View style={{ flex: 1 }}>
      <MapView
        ref={map}
        key={`${center.lat},${center.lng}`}
        style={{ flex: 1 }}
        initialRegion={initial}
        onRegionChangeComplete={(r, details) => {
          setRegion(r);
          if (details?.isGesture) setMoved(true);
        }}
        onPress={() => onSelect(null)}
        showsPointsOfInterests={false}
        showsUserLocation={!!you}
        showsMyLocationButton={false}
        mapPadding={{ top: 0, left: 0, right: 0, bottom: bottomInset }}
      >
        {groups.map((g) => {
          if (g.length === 1) return marker(g[0], false);
          const lat = g.reduce((s, p) => s + p.lat, 0) / g.length;
          const lng = g.reduce((s, p) => s + p.lng, 0) / g.length;
          return (
            <Marker
              key={`c-${g[0].id}-${g.length}`}
              coordinate={{ latitude: lat, longitude: lng }}
              tracksViewChanges={false}
              onPress={(e) => {
                e.stopPropagation();
                map.current?.animateToRegion({ latitude: lat, longitude: lng, latitudeDelta: region.latitudeDelta / 3, longitudeDelta: region.longitudeDelta / 3 });
              }}
              accessibilityLabel={`${g.length} places here. Zoom in`}
            >
              <ClusterPin count={g.length} />
            </Marker>
          );
        })}
        {selected && marker(selected, true)}
      </MapView>

      {moved && (
        <View pointerEvents="box-none" style={{ position: 'absolute', top: 12, left: 0, right: 0, alignItems: 'center' }}>
          <Tap
            haptic
            onPress={() => {
              onSearchArea({ lat: region.latitude, lng: region.longitude });
              setMoved(false);
            }}
            accessibilityLabel="Search this area"
            style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 40, paddingHorizontal: 16, borderRadius: 20, backgroundColor: color.paper, borderWidth: 1, borderColor: color.lineStrong }}
          >
            <Icon name="refresh" size={17} color={color.maroon} strokeWidth={2} />
            <T style={{ fontFamily: font.semibold, fontSize: 15, color: color.maroon }}>Search this area</T>
          </Tap>
        </View>
      )}

      <Tap
        onPress={() => {
          const c = you ?? center;
          map.current?.animateToRegion({ latitude: c.lat, longitude: c.lng, latitudeDelta: 0.04, longitudeDelta: 0.04 });
          setMoved(false);
          if (you) onSearchArea(you);
        }}
        accessibilityLabel={you ? 'Center on my location' : 'Back to the search area'}
        style={{ position: 'absolute', right: 16, bottom: bottomInset + 16, width: 48, height: 48, borderRadius: 24, backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center', shadowColor: '#000', shadowOpacity: 0.16, shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 3 }}
      >
        <Icon name="navigateFill" size={20} color={color.ink} />
      </Tap>
    </View>
  );
}
