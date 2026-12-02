import * as Location from 'expo-location';
import { useSyncExternalStore } from 'react';

import { setHereNow } from './here';

/**
 * Where you are, once you allow it. Asked from Explore ("Use my location"), never on launch.
 * Until then distances are measured from campus. `here()` is what distance helpers use.
 */
export type Here = { status: 'unasked' | 'asking' | 'granted' | 'denied' | 'unavailable'; coords?: { lat: number; lng: number } };

let state: Here = { status: 'unasked' };
const subs = new Set<() => void>();
const set = (next: Here) => {
  state = next;
  setHereNow(next.coords);
  subs.forEach((f) => f());
};


export async function askLocation() {
  if (state.status === 'asking') return;
  set({ ...state, status: 'asking' });
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') return set({ status: 'denied' });
    const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
    set({ status: 'granted', coords: { lat: pos.coords.latitude, lng: pos.coords.longitude } });
  } catch {
    set({ status: 'unavailable' });
  }
}

/** On a return visit, pick the location back up silently if permission was already given. */
export async function resumeLocation() {
  if (state.status !== 'unasked') return;
  try {
    const { status } = await Location.getForegroundPermissionsAsync();
    if (status === 'granted') await askLocation();
  } catch {
    // stay unasked
  }
}

export function useHere(): Here {
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => state,
  );
}
