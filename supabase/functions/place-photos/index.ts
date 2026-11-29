// Supabase Edge Function: public photos for one restaurant.
// POST { name, lat, lng, address? } -> { provider, placeId, photos: [{ url, width, height, author?, source, sourceUrl? }] }
//
// The provider key lives only here, as a function secret:
//   supabase secrets set FOURSQUARE_API_KEY=...        (Foursquare, default)
//   supabase secrets set PHOTO_PROVIDER=google GOOGLE_PLACES_API_KEY=...   (to switch later)
// Deploy: supabase functions deploy place-photos
// The app calls this once per restaurant-page visit and never sees the key.

type Photo = { url: string; width?: number; height?: number; author?: string; source: string; sourceUrl?: string };
type Query = { name: string; lat: number; lng: number; address?: string };
type Provider = (q: Query) => Promise<{ placeId?: string; photos: Photo[] }>;

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

// ── Foursquare Places API (2025-06-17) ─────────────────────────────────────
const FSQ = 'https://places-api.foursquare.com';
const fsqHeaders = () => ({
  Authorization: `Bearer ${Deno.env.get('FOURSQUARE_API_KEY')}`,
  'X-Places-Api-Version': '2025-06-17',
  Accept: 'application/json',
});

const foursquare: Provider = async ({ name, lat, lng, address }) => {
  // 1. Match the restaurant to a Foursquare place (match first, nearby search as a fallback).
  let placeId: string | undefined;
  const m = new URL(`${FSQ}/places/match`);
  m.searchParams.set('name', name);
  m.searchParams.set('ll', `${lat},${lng}`);
  if (address) m.searchParams.set('address', address);
  const mr = await fetch(m, { headers: fsqHeaders() });
  if (mr.ok) placeId = (await mr.json())?.place?.fsq_place_id;
  if (!placeId) {
    const s = new URL(`${FSQ}/places/search`);
    s.searchParams.set('query', name);
    s.searchParams.set('ll', `${lat},${lng}`);
    s.searchParams.set('radius', '300');
    s.searchParams.set('limit', '1');
    const sr = await fetch(s, { headers: fsqHeaders() });
    if (sr.ok) placeId = (await sr.json())?.results?.[0]?.fsq_place_id;
  }
  if (!placeId) return { photos: [] };

  // 2. Get Place Photos, food first. URL = prefix + size + suffix.
  const p = new URL(`${FSQ}/places/${placeId}/photos`);
  p.searchParams.set('limit', '12');
  p.searchParams.set('sort', 'POPULAR');
  p.searchParams.set('classifications', 'food_or_drink');
  const pr = await fetch(p, { headers: fsqHeaders() });
  if (!pr.ok) return { placeId, photos: [] };
  const list = (await pr.json()) as { prefix: string; suffix: string; width?: number; height?: number; user?: { first_name?: string; last_name?: string } }[];
  return {
    placeId,
    photos: (Array.isArray(list) ? list : []).map((x) => ({
      url: `${x.prefix}800x800${x.suffix}`,
      width: x.width,
      height: x.height,
      author: x.user ? [x.user.first_name, x.user.last_name?.[0] && `${x.user.last_name[0]}.`].filter(Boolean).join(' ') : undefined,
      source: 'Foursquare',
      sourceUrl: `https://foursquare.com/v/${placeId}`,
    })),
  };
};

// ── Google Places (New), for when it replaces Foursquare ───────────────────
const google: Provider = async ({ name, lat, lng }) => {
  const key = Deno.env.get('GOOGLE_PLACES_API_KEY')!;
  const r = await fetch('https://places.googleapis.com/v1/places:searchText', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Goog-Api-Key': key, 'X-Goog-FieldMask': 'places.id,places.photos' },
    body: JSON.stringify({ textQuery: name, locationBias: { circle: { center: { latitude: lat, longitude: lng }, radius: 300 } }, maxResultCount: 1 }),
  });
  const place = r.ok ? (await r.json())?.places?.[0] : undefined;
  if (!place) return { photos: [] };
  // skipHttpRedirect returns a short-lived photoUri on googleusercontent.com, so the key
  // never reaches the app.
  type GPhoto = { name: string; widthPx: number; heightPx: number; authorAttributions?: { displayName: string; uri: string }[] };
  const photos = await Promise.all(
    ((place.photos ?? []) as GPhoto[]).slice(0, 12).map(async (ph) => {
      const m = await fetch(`https://places.googleapis.com/v1/${ph.name}/media?maxWidthPx=800&skipHttpRedirect=true`, { headers: { 'X-Goog-Api-Key': key } });
      const uri = m.ok ? (await m.json())?.photoUri : undefined;
      return uri ? { url: uri, width: ph.widthPx, height: ph.heightPx, author: ph.authorAttributions?.[0]?.displayName, source: 'Google Maps', sourceUrl: ph.authorAttributions?.[0]?.uri } : undefined;
    }),
  );
  return { placeId: place.id, photos: photos.filter((x): x is Photo => !!x) };
};

const providers: Record<string, Provider> = { foursquare, google };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  try {
    const q = (await req.json()) as Query;
    if (!q?.name || typeof q.lat !== 'number' || typeof q.lng !== 'number') return json({ error: 'name, lat and lng are required' }, 400);
    const name = Deno.env.get('PHOTO_PROVIDER') ?? 'foursquare';
    const result = await (providers[name] ?? foursquare)(q);
    return json({ provider: name, ...result });
  } catch (e) {
    return json({ error: String(e), photos: [] }, 500);
  }
});

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'public, max-age=86400' } });
