// Builds src/data/certified.json from the certifier exports in data/raw/.
//   node scripts/build-certified.mjs
//
// data/raw/hms.tsv    name, address, lat, lng, cuisines(|), meats(|), expires
//                      from https://hmsusa.org/certified-listing (restaurants,
//                      status Certified or Reinstated, US only)
// data/raw/hfsaa.tsv  name, cuisine, address, lat, lng
//                      from https://www.hfsaa.org/chapters (store locator,
//                      butcher-only grocery listings removed; coordinates are
//                      ZIP-code centroids, so pins are approximate)
import { readFileSync, writeFileSync } from 'node:fs';

const CHECKED = '2026-11';
const read = (f) =>
  readFileSync(new URL(`../data/raw/${f}`, import.meta.url), 'utf8')
    .trim()
    .split('\n')
    .map((l) => l.split('\t'));

const MEATS = { C: 'chicken', L: 'lamb', G: 'goat', V: 'veal', B: 'beef', Turkey: 'turkey' };
const tidy = (s) =>
  s
    .replace(/\s+/g, ' ')
    .replace(/\s*\((only this location|only this restaurant[^)]*|name changed)\)/gi, '')
    .trim();
const titleCase = (s) =>
  s === s.toUpperCase() && /[A-Z]{3}/.test(s) ? s.toLowerCase().replace(/\b([a-z])/g, (m) => m.toUpperCase()) : s;
const cityOf = (addr) => {
  const m = addr.match(/,\s*([^,]+?),?\s+([A-Z]{2})\b(?:\s*-?\s*\d{5})?/);
  return m ? `${titleCase(m[1].trim())}, ${m[2]}` : '';
};
const streetOf = (addr) => titleCase(addr.split(',')[0].trim());

const CUISINE_MAP = {
  'INDO-PAK': 'Indo-Pak', 'MIDDLE EASTERN': 'Middle Eastern', AMERICAN: 'American', AFGHAN: 'Afghan', FUSION: 'Fusion',
  CHINESE: 'Chinese', THAI: 'Thai', DESSERT: 'Desserts', MEXICAN: 'Mexican', PORTUGUESE: 'Peri peri', UZBEK: 'Uzbek',
  LAOTIAN: 'Laotian', BURMESE: 'Burmese', ITALIAN: 'Italian', JAPANESE: 'Japanese', KOREAN: 'Korean', OTHER: 'Halal',
  'DINING HALL': 'Dining hall',
};
// HMS tags several cuisines; pick the most specific one to show.
const PREF = ['Pakistani', 'Indian', 'Bangladeshi', 'Afghani', 'Lebanese', 'Persian', 'Turkish', 'Mexican', 'Korean', 'Chinese', 'Thai',
  'Italian', 'Portuguese', 'Peruvian', 'Middle Eastern', 'Mediterranean', 'Pizza', 'Burgers', 'Chicken', 'Barbecue', 'Bakery', 'Cafe', 'Desserts', 'American', 'Fast Food'];
const pick = (list) => PREF.find((p) => list.includes(p)) ?? list[0] ?? 'Halal';

const motifFor = (c, name) => {
  const s = `${c} ${name}`.toLowerCase();
  if (/burger|smash/.test(s)) return 'burger';
  if (/taco|mexican|burrito|guac/.test(s)) return 'taco';
  if (/chicken|wing|peri|broast/.test(s)) return 'chicken';
  if (/dessert|cake|bakery|cafe|tea|coffee|mochi|ice cream|cookie|sweet/.test(s)) return 'sweet';
  if (/chinese|thai|ramen|noodle|uyghur|asian|laotian|burmese|korean|japanese/.test(s)) return 'noodle';
  if (/pizza|manakeesh|naan/.test(s)) return 'flatbread';
  if (/kabab|kabob|kebab|grill|bbq|barbecue|shawarma|gyro|mandi|tandoor/.test(s)) return 'grill';
  return 'bowl';
};

const out = [];
const seen = new Set();
const push = (r) => {
  const key = `${r.name.toLowerCase().replace(/[^a-z0-9]/g, '')}|${r.address.toLowerCase().match(/^\s*[\w-]+/)?.[0]}`;
  if (seen.has(key)) return;
  seen.add(key);
  out.push(r);
};

for (const [name, address, lat, lng, cuisines, meats, expires] of read('hms.tsv')) {
  const list = cuisines ? cuisines.split('|') : [];
  const cuisine = pick(list);
  const meatList = meats ? meats.split('|').map((m) => MEATS[m]).filter(Boolean) : [];
  push({
    c: 'hms',
    name: tidy(name),
    cuisine,
    city: cityOf(address),
    address: streetOf(address),
    lat: +lat,
    lng: +lng,
    tags: [...new Set(list.map((x) => x.toLowerCase()))],
    meats: meatList,
    expires,
    motif: motifFor(list.join(' '), name),
  });
}

for (const [name, cuisineRaw, address, lat, lng] of read('hfsaa.tsv')) {
  const cuisine = CUISINE_MAP[cuisineRaw] ?? 'Halal';
  push({
    c: 'hfsaa',
    name: tidy(name),
    cuisine,
    city: cityOf(address),
    address: streetOf(address),
    lat: +lat,
    lng: +lng,
    tags: [cuisine.toLowerCase()],
    meats: [],
    motif: motifFor(cuisine, name),
  });
}

writeFileSync(
  new URL('../src/data/certified.json', import.meta.url),
  JSON.stringify({ checked: CHECKED, places: out.map((r, i) => ({ id: `c_${r.c}_${i}`, ...r })) }),
);
const byState = out.reduce((m, r) => ((m[r.city.slice(-2)] = (m[r.city.slice(-2)] ?? 0) + 1), m), {});
console.log(`${out.length} certified places (HMS ${out.filter((r) => r.c === 'hms').length}, HFSAA ${out.filter((r) => r.c === 'hfsaa').length})`);
console.log(JSON.stringify(byState));
console.log('no city:', out.filter((r) => !r.city).map((r) => r.name));
