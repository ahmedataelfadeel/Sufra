import { useEffect, useMemo, useState } from 'react';

import type { Rating, Restaurant } from './types';

/**
 * Public photos of a restaurant, behind one swappable interface.
 * The default source calls our Supabase Edge Function (supabase/functions/place-photos),
 * which holds the Foursquare key and can switch to Google Places with one secret.
 * No provider key ever ships in the app.
 */
export type PublicPhoto = { url: string; width?: number; height?: number; author?: string; source: string; sourceUrl?: string };

export type PhotoSource = { name: string; load: (place: Restaurant) => Promise<PublicPhoto[]> };

const FUNCTIONS_URL = process.env.EXPO_PUBLIC_SUPABASE_URL ? `${process.env.EXPO_PUBLIC_SUPABASE_URL}/functions/v1` : undefined;
const ANON = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;

export const edgeFunctionSource: PhotoSource = {
  name: 'edge-function',
  load: async (place) => {
    if (!FUNCTIONS_URL || !ANON) return [];
    const res = await fetch(`${FUNCTIONS_URL}/place-photos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${ANON}`, apikey: ANON },
      body: JSON.stringify({ name: place.name, lat: place.lat, lng: place.lng, address: place.address }),
    });
    if (!res.ok) return [];
    const body = (await res.json()) as { photos?: PublicPhoto[] };
    return body.photos ?? [];
  },
};

/** Swap this to change where public photos come from. */
let source: PhotoSource = edgeFunctionSource;
export const setPhotoSource = (s: PhotoSource) => {
  source = s;
};

/** Whether a public photo provider is configured for this build. */
export const publicPhotosConfigured = () => source !== edgeFunctionSource || (!!FUNCTIONS_URL && !!ANON);

export type GalleryPhoto = { uri: string; credit: string };

// One request per place per session, shared by thumbnails and the restaurant page.
const cache = new Map<string, Promise<PublicPhoto[]>>();
const loadOnce = (place: Restaurant) => {
  let p = cache.get(place.id);
  if (!p) {
    p = source.load(place).catch(() => []);
    cache.set(place.id, p);
  }
  return p;
};

/** The first public photo of a place (what a maps search shows first), once a provider is configured. */
export function usePlaceCover(place: Restaurant | undefined) {
  const [cover, setCover] = useState<GalleryPhoto | null>(null);
  useEffect(() => {
    if (!place || place.cover || !publicPhotosConfigured()) return;
    let live = true;
    loadOnce(place).then((ps) => {
      const p = ps[0];
      if (live && p) setCover({ uri: p.url, credit: p.author ? `Photo by ${p.author} · ${p.source}` : `Photo via ${p.source}` });
    });
    return () => {
      live = false;
    };
  }, [place?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  return cover;
}

/**
 * Loads public photos once when the restaurant page opens (one call per visit).
 * Falls back to friends' photos, then to nothing (the page shows a plain box).
 */
export function useGalleryPhotos(place: Restaurant | undefined, friendRatings: Rating[], userName: (id: string) => string) {
  const [publicPhotos, setPublic] = useState<PublicPhoto[] | null>(null);
  useEffect(() => {
    if (!place) return;
    let live = true;
    loadOnce(place).then((p) => live && setPublic(p));
    return () => {
      live = false;
    };
  }, [place?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  return useMemo<{ photos: GalleryPhoto[]; loading: boolean; kind: 'public' | 'friends' | 'none' }>(() => {
    if (publicPhotos && publicPhotos.length)
      return {
        loading: false,
        kind: 'public',
        photos: publicPhotos.map((p) => ({ uri: p.url, credit: p.author ? `Photo by ${p.author} · ${p.source}` : `Photo via ${p.source}` })),
      };
    const cover = place?.cover ? [{ uri: place.cover.uri, credit: place.cover.credit }] : [];
    const mine = [...cover, ...friendRatings.filter((r) => r.photoUri).map((r) => ({ uri: r.photoUri!, credit: `Photo by ${userName(r.userId)} · Sufra` }))];
    return { loading: publicPhotos === null && !mine.length, kind: mine.length ? 'friends' : 'none', photos: mine };
  }, [publicPhotos, friendRatings, userName, place?.cover]);
}
