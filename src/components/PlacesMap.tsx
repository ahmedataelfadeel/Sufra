import { router } from 'expo-router';
import { Text, View } from 'react-native';
import MapView, { Marker } from 'react-native-maps';

import { CAMPUS, useStore } from '../data/store';
import type { Restaurant } from '../data/types';
import { color, font, scoreTone } from '../theme';

// Native map with score pins. A web fallback lives in PlacesMap.web.tsx.
export function PlacesMap({ places }: { places: Restaurant[] }) {
  const { stats } = useStore();
  return (
    <MapView
      style={{ flex: 1 }}
      initialRegion={{ latitude: CAMPUS.lat + 0.012, longitude: CAMPUS.lng - 0.03, latitudeDelta: 0.16, longitudeDelta: 0.16 }}
      showsPointsOfInterests={false}
      showsUserLocation={false}
    >
      {places.map((p) => {
        const s = stats(p.id).avg;
        const tone = scoreTone(s);
        return (
          <Marker key={p.id} coordinate={{ latitude: p.lat, longitude: p.lng }} onCalloutPress={() => router.push(`/restaurant/${p.id}`)} title={p.name} description={`${p.cuisine} · ${s.toFixed(1)}`}>
            <View style={{ alignItems: 'center' }}>
              <View
                style={{
                  paddingHorizontal: 7,
                  height: 24,
                  borderRadius: 12,
                  backgroundColor: tone.bg === color.maroon ? color.maroon : color.card,
                  borderWidth: 1.5,
                  borderColor: color.maroon,
                  justifyContent: 'center',
                }}
              >
                <Text style={{ fontFamily: font.bold, fontSize: 12, color: tone.bg === color.maroon ? color.white : color.maroon }}>{s.toFixed(1)}</Text>
              </View>
              <View style={{ width: 2, height: 6, backgroundColor: color.maroon }} />
            </View>
          </Marker>
        );
      })}
    </MapView>
  );
}
