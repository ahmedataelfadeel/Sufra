// Pure helpers shared by the phone app (src/) and the web app (web/). No React Native here.
import { hereNow } from './here';
import type { HalalFilter, HalalPrefs, Rating, Restaurant, TrustSource } from './types';

// The demo pins "you" to the middle of campus so distances read sensibly.
export const CAMPUS = { lat: 34.0224, lng: -118.2851 };

/** Places to browse from in Explore. Sufra covers certified spots nationwide. */
export const ANCHORS = [
  { key: 'usc', label: 'USC', lat: CAMPUS.lat, lng: CAMPUS.lng },
  { key: 'chi', label: 'Chicago', lat: 41.8781, lng: -87.6298 },
  { key: 'nyc', label: 'New York', lat: 40.7128, lng: -74.006 },
  { key: 'dfw', label: 'Dallas', lat: 32.9483, lng: -96.7299 },
  { key: 'sf', label: 'Bay Area', lat: 37.5485, lng: -121.9886 },
  { key: 'det', label: 'Detroit', lat: 42.4734, lng: -83.2219 },
  { key: 'dc', label: 'DC area', lat: 38.9072, lng: -77.0369 },
] as const;
export type Anchor = (typeof ANCHORS)[number];

export const fmtMiles = (mi: number) => (mi < 10 ? `${mi.toFixed(1)} mi` : `${Math.round(mi).toLocaleString('en-US')} mi`);

/** Miles from `b`: your location once you've shared it, campus until then. */
export function milesFrom(a: { lat: number; lng: number }, b: { lat: number; lng: number } = hereNow() ?? CAMPUS) {
  const R = 3958.8;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export type PlaceStats = { avg: number; count: number; friendAvg?: number; friendCount: number; friendIds: string[] };


/** Score summary for one place, friends first. */
export function placeStats(ratings: Rating[], restaurantId: string, friendIds: string[]): PlaceStats {
  const all = ratings.filter((r) => r.restaurantId === restaurantId);
  const friends = all.filter((r) => friendIds.includes(r.userId));
  const mean = (xs: Rating[]) => (xs.length ? xs.reduce((s, r) => s + r.score, 0) / xs.length : 0);
  return {
    avg: mean(all),
    count: all.length,
    friendAvg: friends.length ? mean(friends) : undefined,
    friendCount: friends.length,
    friendIds: [...new Set(friends.map((r) => r.userId))],
  };
}

// ── Queries ────────────────────────────────────────────────────────────────

// Filters only match facts we've confirmed: an unknown never passes a filter.
export function matchesFilters(r: Restaurant, filters: Set<HalalFilter>) {
  const h = r.halal;
  if (filters.has('zabiha') && h.zabiha !== true) return false;
  if (filters.has('nonZabiha') && h.zabiha !== false) return false;
  if (filters.has('hand') && h.slaughter !== 'hand') return false;
  if (filters.has('machine') && h.slaughter !== 'machine') return false;
  if (filters.has('noAlcohol') && h.servesAlcohol !== false) return false;
  if (filters.has('noPork') && h.servesPork !== false) return false;
  if (filters.has('noCross') && h.crossContamination !== false) return false;
  return true;
}

// ── Halal standards (the questionnaire) ────────────────────────────────────

export const TRUST_OPTIONS: { key: TrustSource; label: string; detail: string }[] = [
  { key: 'HMS', label: 'HMS', detail: 'Halal Monitoring Services' },
  { key: 'HFSAA', label: 'HFSAA', detail: 'Halal Food Standards Alliance of America' },
  { key: 'otherCertifier', label: 'Other certifiers', detail: 'Any other named certifier' },
  { key: 'team', label: 'Sufra team checks', detail: 'We confirmed it with the restaurant' },
  { key: 'restaurant', label: 'The restaurant’s word', detail: 'The restaurant says it’s fully halal' },
];

/** Accepts everything; nothing is hidden until someone answers the questionnaire. */
export const OPEN_PREFS: HalalPrefs = {
  zabihaOnly: false,
  handSlaughterOnly: false,
  noPork: false,
  noAlcohol: false,
  noCrossContamination: false,
  trust: TRUST_OPTIONS.map((t) => t.key),
  strict: false,
};

export function trustSourceOf(r: Restaurant): TrustSource {
  const h = r.halal;
  if (h.path === 'team') return 'team';
  if (h.path === 'listed') return 'restaurant';
  if (h.certifier?.startsWith('HMS')) return 'HMS';
  if (h.certifier?.startsWith('HFSAA')) return 'HFSAA';
  return 'otherCertifier';
}

export type PrefCheck = {
  /** meets: every requirement confirmed. unknown: nothing broken, something unconfirmed. fails: breaks one. */
  status: 'meets' | 'unknown' | 'fails';
  fails: string[];
  unknown: string[];
};

/**
 * Check a place against someone's standard. A fact we haven't confirmed is never treated as
 * passing or failing: it's reported as unknown, and only `strict` hides it.
 */
export function checkPrefs(r: Restaurant, p: HalalPrefs): PrefCheck {
  const h = r.halal;
  const fails: string[] = [];
  const unknown: string[] = [];
  const need = (on: boolean, value: boolean | null, ok: boolean, failLabel: string, unknownLabel: string) => {
    if (!on) return;
    if (value === null) unknown.push(unknownLabel);
    else if (!ok) fails.push(failLabel);
  };
  if (!p.trust.includes(trustSourceOf(r))) fails.push(h.path === 'certified' ? `Certified by ${h.certifier}` : h.path === 'team' ? 'Checked by the Sufra team' : 'Only the restaurant’s word');
  need(p.zabihaOnly, h.zabiha, h.zabiha === true, 'Not zabiha', 'Zabiha');
  need(p.handSlaughterOnly, h.slaughter === null ? null : true, h.slaughter === 'hand', 'Machine-slaughtered', 'Slaughter method');
  need(p.noPork, h.servesPork, h.servesPork === false, 'Serves pork', 'Pork');
  need(p.noAlcohol, h.servesAlcohol, h.servesAlcohol === false, 'Serves alcohol', 'Alcohol');
  need(p.noCrossContamination, h.crossContamination, h.crossContamination === false, 'Cross-contamination risk', 'Cross-contamination');
  return { status: fails.length ? 'fails' : unknown.length ? 'unknown' : 'meets', fails, unknown };
}

/** Whether a place shows up for someone with this standard. */
export function visibleFor(r: Restaurant, p: HalalPrefs) {
  const c = checkPrefs(r, p);
  return c.status === 'meets' || (c.status === 'unknown' && !p.strict);
}

/** "Zabiha, no pork, no cross-contamination · HMS, HFSAA" — a one-line summary. */
export function prefsSummary(p: HalalPrefs) {
  const reqs = [
    p.zabihaOnly && 'zabiha',
    p.handSlaughterOnly && 'hand-slaughtered',
    p.noPork && 'no pork',
    p.noAlcohol && 'no alcohol or wine',
    p.noCrossContamination && 'no cross-contamination',
  ].filter(Boolean) as string[];
  const trust = p.trust.length === TRUST_OPTIONS.length ? 'any source' : TRUST_OPTIONS.filter((t) => p.trust.includes(t.key)).map((t) => t.label).join(', ');
  const head = reqs.length ? reqs.join(', ') : 'Any halal';
  return `${head[0].toUpperCase()}${head.slice(1)} · trusts ${trust}`;
}

/** Search by dish, cuisine or name. Nobody needs to type "halal". */
export function matchesQuery(r: Restaurant, q: string) {
  const needle = q.trim().toLowerCase().replace(/\bhalal\b/g, '').trim();
  if (!needle) return true;
  return [r.name, r.cuisine, r.neighborhood, ...r.dishes].some((s) => s.toLowerCase().includes(needle));
}

/** Which dish matched, so results can say "birria" under the name. */
export function matchedDish(r: Restaurant, q: string) {
  const needle = q.trim().toLowerCase();
  if (!needle) return undefined;
  return r.dishes.find((d) => d.toLowerCase().includes(needle));
}

export function timeAgo(iso: string) {
  const s = (Date.now() - new Date(iso).getTime()) / 1000;
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 7 * 86400) return `${Math.floor(s / 86400)}d`;
  return new Date(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function monthLabel(isoMonth: string) {
  const [y, m] = isoMonth.split('-').map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

// ── Rank and taste match (feed meta line) ──────────────────────────────────

/** Where a place sits in someone's own list: best score first, newest breaks ties. */
export function rankOf(ratings: Rating[], userId: string, restaurantId: string): { rank: number; total: number } | undefined {
  const mine = ratings.filter((r) => r.userId === userId).sort((a, b) => b.score - a.score || b.createdAt.localeCompare(a.createdAt));
  const i = mine.findIndex((r) => r.restaurantId === restaurantId);
  return i < 0 ? undefined : { rank: i + 1, total: mine.length };
}

/**
 * How closely two people's taste lines up, 0–100. Uses only places both have rated:
 * 100 means identical scores, 0 means as far apart as the 1–5 scale allows.
 * Undefined until they share at least two places, so a single overlap can't claim 100%.
 */
export function tasteMatch(ratings: Rating[], a: string, b: string): number | undefined {
  if (a === b) return undefined;
  const theirs = new Map(ratings.filter((r) => r.userId === b).map((r) => [r.restaurantId, r.score]));
  const diffs = ratings.filter((r) => r.userId === a && theirs.has(r.restaurantId)).map((r) => Math.abs(r.score - theirs.get(r.restaurantId)!));
  if (diffs.length < 2) return undefined;
  const mean = diffs.reduce((s, d) => s + d, 0) / diffs.length;
  return Math.round(100 * (1 - mean / 4));
}
