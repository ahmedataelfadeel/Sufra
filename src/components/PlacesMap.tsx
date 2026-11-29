import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Text, View } from 'react-native';
import MapView, { Marker, type Region } from 'react-native-maps';

import { useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, radius, scoreTier, scoreTone, space } from '../theme';

// With ~600 places nationwide, drawing every custom marker makes the map
// crawl. We only draw what's inside the visible region, capped, and say so.
const MAX_PINS = 80;

export function PlacesMap({ places, center }: { places: Restaurant[]; center: { lat: number; lng: number } }) {
  const { stats } = useStore();
  const initial: Region = { latitude: center.lat, longitude: center.lng, latitudeDelta: 0.35, longitudeDelta: 0.35 };
  const [region, setRegion] = useState<Region>(initial);

  const visible = useMemo(() => {
    const inView = places.filter(
      (p) => Math.abs(p.lat - region.latitude) <= region.latitudeDelta / 2 && Math.abs(p.lng - region.longitude) <= region.longitudeDelta / 2,
    );
    return { pins: inView.slice(0, MAX_PINS), total: inView.length };
  }, [places, region]);

  return (
    <View style={{ flex: 1 }}>
      <MapView
        key={`${center.lat},${center.lng}`}
        style={{ flex: 1 }}
        initialRegion={initial}
        onRegionChangeComplete={setRegion}
        showsPointsOfInterests={false}
      >
        {visible.pins.map((p) => {
          const st = stats(p.id);
          const solid = st.count > 0 && scoreTier(st.avg) === 'great';
          return (
            <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} title={p.name} description={p.cuisine} onCalloutPress={() => router.push(`/restaurant/${p.id}`)} tracksViewChanges={false}>
              {st.count > 0 ? (
                <View style={{ alignItems: 'center' }}>
                  <View style={{ paddingHorizontal: 8, height: 24, borderRadius: 12, backgroundColor: solid ? color.maroon : color.card, borderWidth: 1.5, borderColor: color.maroon, justifyContent: 'center' }}>
                    <Text style={{ fontFamily: font.bold, fontSize: 12, color: solid ? color.white : color.maroon }}>{st.avg.toFixed(1)}</Text>
                  </View>
                  <View style={{ width: 2, height: 6, backgroundColor: color.maroon }} />
                </View>
              ) : (
                <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: color.paper, borderWidth: 3, borderColor: color.maroon }} />
              )}
            </Marker>
          );
        })}
      </MapView>
      {visible.total > MAX_PINS && (
        <View style={{ position: 'absolute', top: space.md, alignSelf: 'center', backgroundColor: color.ink, paddingHorizontal: space.md, paddingVertical: 8, borderRadius: radius.pill }}>
          <Text style={{ fontFamily: font.medium, fontSize: 12, color: color.paper }}>
            Showing {MAX_PINS} of {visible.total} here. Zoom in for more.
          </Text>
        </View>
      )}
    </View>
  );
}
