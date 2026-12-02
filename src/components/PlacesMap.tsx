import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, radius, space } from '../theme';
import { Pin, PinCard } from './PinCard';

// With ~600 places nationwide, drawing every custom marker makes the map
// crawl. We only draw what's inside the visible region, capped, and say so.
const MAX_PINS = 80;

export function PlacesMap({ places, center, you }: { places: Restaurant[]; center: { lat: number; lng: number }; you?: { lat: number; lng: number } }) {
  const { stats } = useStore();
  // Centred on you: a tighter view (about 3 miles across) so nearby spots are readable.
  const near = !!you && you.lat === center.lat && you.lng === center.lng;
  const initial: Region = { latitude: center.lat, longitude: center.lng, latitudeDelta: near ? 0.06 : 0.35, longitudeDelta: near ? 0.06 : 0.35 };
  const [region, setRegion] = useState<Region>(initial);
  const [pickedId, setPickedId] = useState<string | null>(null);
  const picked = pickedId ? places.find((p) => p.id === pickedId) : undefined;

  const visible = useMemo(() => {
    const inView = places.filter(
      (p) => Math.abs(p.lat - region.latitude) <= region.latitudeDelta / 2 && Math.abs(p.lng - region.longitude) <= region.longitudeDelta / 2,
    );
    const pins = inView.slice(0, MAX_PINS);
    // Keep the tapped pin drawn even if it scrolls past the cap.
    if (picked && !pins.includes(picked)) pins.push(picked);
    return { pins, total: inView.length };
  }, [places, region, picked]);

  return (
    <View style={{ flex: 1 }}>
      <MapView
        key={`${center.lat},${center.lng}`}
        style={{ flex: 1 }}
        initialRegion={initial}
        onRegionChangeComplete={setRegion}
        onPress={() => setPickedId(null)}
        showsPointsOfInterests={false}
        showsUserLocation={!!you}
        showsMyLocationButton={!!you}
      >
        {visible.pins.map((p) => {
          const st = stats(p.id);
          const active = p.id === pickedId;
          return (
            <Marker
              key={`${p.id}-${active ? 1 : 0}`}
              coordinate={{ latitude: p.lat, longitude: p.lng }}
              onPress={(e) => {
                e.stopPropagation();
                setPickedId(p.id);
              }}
              tracksViewChanges={false}
              zIndex={active ? 10 : 1}
              accessibilityLabel={p.name}
            >
              <Pin score={st.count > 0 ? st.avg : undefined} active={active} />
            </Marker>
          );
        })}
      </MapView>
      {visible.total > MAX_PINS && (
        <View style={{ position: 'absolute', top: space.md, alignSelf: 'center', backgroundColor: color.white, borderWidth: 1, borderColor: color.lineStrong, paddingHorizontal: space.md, paddingVertical: 8, borderRadius: radius.pill }}>
          <Text style={{ fontFamily: font.semibold, fontSize: 12, color: color.ink }}>
            Showing {MAX_PINS} of {visible.total} here. Zoom in for more.
          </Text>
        </View>
      )}
      {picked && <PinCard place={picked} onClose={() => setPickedId(null)} />}
    </View>
  );
}
