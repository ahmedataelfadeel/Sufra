// SAMPLE DATA. Every restaurant, certifier and review here is made up for the
// demo. Swap in real, verified listings before anyone relies on them.
import type { Rating, Restaurant, User } from './types';

export const ME = 'u_omar';

export const users: User[] = [
  { id: 'u_omar', name: 'Omar Haddad', handle: 'omar', school: 'USC', year: "'28", bio: 'Will drive 40 minutes for good shawarma.', tint: '#C9B79C' },
  { id: 'u_yasa', name: 'Yasa', handle: 'yasa', school: 'USC', year: "'28", bio: 'Birria evangelist. Ask me about consommé.', tint: '#D9A68C' },
  { id: 'u_moussa', name: 'Moussa Ba', handle: 'moussa', school: 'USC', year: "'28", bio: 'Thieboudienne or nothing.', tint: '#9FB0A0' },
  { id: 'u_rahat', name: 'Rahat Khan', handle: 'rahat', school: 'USC', year: "'28", bio: 'Biryani ranker. Strong opinions on raita.', tint: '#C4A9C9' },
  { id: 'u_mohammed', name: 'Mohammed', handle: 'mohammed', school: 'USC', year: "'28", bio: 'Late-night wings, early-morning regret.', tint: '#A9BCD0' },
  { id: 'u_ahmed', name: 'Ahmed', handle: 'ahmed', school: 'USC', year: "'28", bio: 'Building Sufra. Rating everything.', tint: '#D8C27E' },
  { id: 'u_layla', name: 'Layla Mansour', handle: 'laylam', school: 'UCLA', bio: 'Dessert first, always.', tint: '#E0B4B4' },
  { id: 'u_hamza', name: 'Hamza Qureshi', handle: 'hamzaq', school: 'USC', bio: 'Smash burgers and second opinions.', tint: '#B8C49A' },
  { id: 'u_sumaya', name: 'Sumaya Ali', handle: 'sumaya', school: 'Cal State LA', bio: 'Somali food is underrated. Fight me.', tint: '#C7B08E' },
  { id: 'u_bilal', name: 'Bilal Rahman', handle: 'bilalr', school: 'USC', bio: 'Ramen tourist.', tint: '#9EB5B9' },
  { id: 'u_noor', name: 'Noor Siddiqui', handle: 'noor', school: 'UCLA', bio: 'Collecting chai spots.', tint: '#D4B6A0' },
];

/** Who follows whom. Omar follows the team plus a couple of others. */
export const follows: Record<string, string[]> = {
  u_omar: ['u_yasa', 'u_moussa', 'u_rahat', 'u_mohammed', 'u_ahmed', 'u_layla'],
  u_yasa: ['u_omar', 'u_moussa', 'u_ahmed', 'u_rahat'],
  u_moussa: ['u_omar', 'u_yasa', 'u_sumaya'],
  u_rahat: ['u_omar', 'u_ahmed', 'u_mohammed'],
  u_mohammed: ['u_omar', 'u_rahat', 'u_hamza'],
  u_ahmed: ['u_omar', 'u_yasa', 'u_rahat', 'u_moussa', 'u_mohammed'],
  u_layla: ['u_noor'],
  u_hamza: ['u_mohammed'],
  u_sumaya: ['u_moussa'],
  u_bilal: [],
  u_noor: ['u_layla'],
};

export const wantToTry: Record<string, string[]> = {
  u_omar: ['r_lahore', 'r_noodle'],
};

const C1 = 'SoCal Halal Council';
const C2 = 'Pacific Halal Board';

export const restaurants: Restaurant[] = [
  {
    id: 'r_birria', name: 'Birria Corner', cuisine: 'Mexican', neighborhood: 'University Park', address: '3021 S Figueroa St',
    price: 1, lat: 34.0262, lng: -118.2779, motif: 'taco',
    dishes: ['birria', 'quesabirria', 'consommé', 'tacos', 'mulitas'],
    halal: { path: 'certified', certifier: C1, verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_alnoor', name: 'Al-Noor Grill', cuisine: 'Lebanese', neighborhood: 'Exposition Park', address: '3870 S Vermont Ave',
    price: 2, lat: 34.0139, lng: -118.2915, motif: 'grill',
    dishes: ['shawarma', 'mixed grill', 'kafta', 'hummus', 'garlic sauce', 'fattoush'],
    halal: { path: 'certified', certifier: C2, verifiedAt: '2026-10', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_sunset', name: 'Sunset Fried Chicken', cuisine: 'Fried chicken', neighborhood: 'Jefferson Park', address: '2650 W Jefferson Blvd',
    price: 1, lat: 34.0254, lng: -118.3176, motif: 'chicken',
    dishes: ['fried chicken', 'nashville hot', 'chicken sandwich', 'tenders', 'wings'],
    halal: { path: 'team', verifiedAt: '2026-11', zabiha: false, slaughter: 'machine', servesAlcohol: false, servesPork: false, note: 'Supplier invoices reviewed by the Sufra team in person.' },
  },
  {
    id: 'r_madina', name: 'Taqueria Al-Madina', cuisine: 'Mexican', neighborhood: 'Pico-Union', address: '1419 W Pico Blvd',
    price: 1, lat: 34.0453, lng: -118.2839, motif: 'taco',
    dishes: ['birria', 'al pastor', 'carne asada', 'burrito', 'tacos'],
    halal: { path: 'certified', certifier: C1, verifiedAt: '2026-09', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_lahore', name: 'Lahore Nights', cuisine: 'Pakistani', neighborhood: 'Koreatown', address: '3312 W 6th St',
    price: 2, lat: 34.0636, lng: -118.2953, motif: 'bowl',
    dishes: ['biryani', 'nihari', 'karahi', 'seekh kabab', 'naan', 'chai'],
    halal: { path: 'certified', certifier: C2, verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_smash', name: 'Crescent Smash', cuisine: 'Burgers', neighborhood: 'Downtown', address: '845 S Broadway',
    price: 2, lat: 34.0430, lng: -118.2560, motif: 'burger',
    dishes: ['smash burger', 'burger', 'fries', 'milkshake', 'chicken sandwich'],
    halal: { path: 'team', verifiedAt: '2026-10', zabiha: false, slaughter: 'machine', servesAlcohol: true, servesPork: false, note: 'Beer is served. All meat on the menu is halal.' },
  },
  {
    id: 'r_noodle', name: 'Lanzhou Hand-Pulled', cuisine: 'Chinese', neighborhood: 'Chinatown', address: '727 N Broadway',
    price: 1, lat: 34.0612, lng: -118.2389, motif: 'noodle',
    dishes: ['hand-pulled noodles', 'beef noodle soup', 'lamb skewers', 'dumplings', 'noodles'],
    halal: { path: 'certified', certifier: C1, verifiedAt: '2026-08', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_teranga', name: 'Teranga Kitchen', cuisine: 'Senegalese', neighborhood: 'Leimert Park', address: '4325 Degnan Blvd',
    price: 2, lat: 34.0061, lng: -118.3317, motif: 'bowl',
    dishes: ['thieboudienne', 'yassa chicken', 'mafe', 'dibi', 'bissap'],
    halal: { path: 'team', verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false, note: 'Owner sources from a zabiha butcher in Inglewood; confirmed by our team.' },
  },
  {
    id: 'r_hodan', name: "Hodan's Somali Kitchen", cuisine: 'Somali', neighborhood: 'Westlake', address: '2001 W 7th St',
    price: 1, lat: 34.0560, lng: -118.2765, motif: 'bowl',
    dishes: ['suqaar', 'bariis', 'goat', 'sambusa', 'canjeero'],
    halal: { path: 'certified', certifier: C2, verifiedAt: '2026-10', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_wings', name: 'Trojan Wing Co.', cuisine: 'Wings', neighborhood: 'University Park', address: '1150 W 30th St',
    price: 1, lat: 34.0287, lng: -118.2810, motif: 'chicken',
    dishes: ['wings', 'lemon pepper', 'buffalo', 'fries', 'tenders'],
    halal: { path: 'team', verifiedAt: '2026-11', zabiha: false, slaughter: 'machine', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_kunafa', name: 'Kunafa House', cuisine: 'Desserts', neighborhood: 'Palms', address: '10305 Venice Blvd',
    price: 1, lat: 34.0175, lng: -118.4058, motif: 'sweet',
    dishes: ['kunafa', 'baklava', 'qatayef', 'turkish coffee', 'dessert'],
    halal: { path: 'team', verifiedAt: '2026-09', zabiha: false, slaughter: 'machine', servesAlcohol: false, servesPork: false, note: 'Dessert shop, no meat served. Gelatin-free.' },
  },
  {
    id: 'r_anatolia', name: 'Anatolia Ocakbaşı', cuisine: 'Turkish', neighborhood: 'Mid-City', address: '5120 W Pico Blvd',
    price: 3, lat: 34.0480, lng: -118.3416, motif: 'grill',
    dishes: ['adana kebab', 'lahmacun', 'pide', 'iskender', 'doner'],
    halal: { path: 'certified', certifier: C1, verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_dhaka', name: 'Dhaka Biryani House', cuisine: 'Bangladeshi', neighborhood: 'Koreatown', address: '3407 W 3rd St',
    price: 1, lat: 34.0688, lng: -118.2930, motif: 'bowl',
    dishes: ['biryani', 'kacchi biryani', 'haleem', 'bhuna khichuri', 'fuchka'],
    halal: { path: 'certified', certifier: C2, verifiedAt: '2026-10', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_zaatar', name: "Za'atar & Co.", cuisine: 'Bakery', neighborhood: 'Arts District', address: '901 E 3rd St',
    price: 1, lat: 34.0453, lng: -118.2353, motif: 'flatbread',
    dishes: ["za'atar manakish", 'manakish', 'cheese fatayer', 'labneh', 'breakfast'],
    halal: { path: 'team', verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_seoul', name: 'Seoul Halal BBQ', cuisine: 'Korean', neighborhood: 'Koreatown', address: '3500 W Olympic Blvd',
    price: 3, lat: 34.0526, lng: -118.3010, motif: 'grill',
    dishes: ['korean bbq', 'bulgogi', 'galbi', 'bibimbap', 'tteokbokki'],
    halal: { path: 'certified', certifier: C1, verifiedAt: '2026-07', zabiha: false, slaughter: 'machine', servesAlcohol: true, servesPork: false, note: 'Soju is served at the bar.' },
  },
  {
    id: 'r_yemeni', name: 'Bab Al-Yemen', cuisine: 'Yemeni', neighborhood: 'Culver City', address: '10822 Washington Blvd',
    price: 2, lat: 34.0145, lng: -118.4010, motif: 'bowl',
    dishes: ['mandi', 'haneeth', 'fahsa', 'saltah', 'adeni chai', 'chai'],
    halal: { path: 'certified', certifier: C2, verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_nashville', name: 'Hot Box Nashville', cuisine: 'Fried chicken', neighborhood: 'Westwood', address: '1065 Gayley Ave',
    price: 2, lat: 34.0623, lng: -118.4475, motif: 'chicken',
    dishes: ['nashville hot', 'fried chicken', 'chicken sandwich', 'mac and cheese'],
    halal: { path: 'team', verifiedAt: '2026-10', zabiha: false, slaughter: 'machine', servesAlcohol: false, servesPork: false },
  },
  {
    id: 'r_chai', name: 'Karak Corner', cuisine: 'Café', neighborhood: 'University Park', address: '3335 S Hoover St',
    price: 1, lat: 34.0230, lng: -118.2860, motif: 'sweet',
    dishes: ['karak chai', 'chai', 'paratha roll', 'samosa', 'chai latte'],
    halal: { path: 'team', verifiedAt: '2026-11', zabiha: true, slaughter: 'hand', servesAlcohol: false, servesPork: false },
  },
];

const H = 60 * 60 * 1000;
const D = 24 * H;
const ago = (ms: number) => new Date(Date.now() - ms).toISOString();

type R = [user: string, place: string, score: number, when: number, review?: string, dish?: string];

const raw: R[] = [
  ['u_yasa', 'r_birria', 5, 2 * H, 'Best birria near campus. Get the consommé and don’t be shy about dunking.', 'quesabirria'],
  ['u_moussa', 'r_alnoor', 4.5, 5 * H, 'Garlic sauce is dangerous. Mixed grill feeds two.', 'mixed grill'],
  ['u_rahat', 'r_dhaka', 5, 9 * H, 'Kacchi biryani that actually tastes like home. Potato included, as it should be.', 'kacchi biryani'],
  ['u_mohammed', 'r_sunset', 5, 14 * H, 'Nashville hot is properly hot. Open till 2am which is the real feature.', 'nashville hot'],
  ['u_ahmed', 'r_sunset', 5, 1 * D, 'Crunch holds up even after the walk back to Parkside.', 'chicken sandwich'],
  ['u_rahat', 'r_sunset', 5, 1.2 * D, 'Okay everyone was right.'],
  ['u_layla', 'r_kunafa', 5, 1.4 * D, 'Kunafa comes out still bubbling. Worth the drive to Palms.', 'kunafa'],
  ['u_ahmed', 'r_birria', 4, 1.6 * D, 'Tacos are great, line is long. Go before 6.', 'tacos'],
  ['u_yasa', 'r_madina', 4.5, 2 * D, 'Al pastor made with lamb. Pineapple and all. Didn’t know I needed this.', 'al pastor'],
  ['u_moussa', 'r_teranga', 5, 2.3 * D, 'Thieboudienne like my aunt makes it. Bring friends, portions are huge.', 'thieboudienne'],
  ['u_hamza', 'r_smash', 4.5, 2.5 * D, 'Thin, lacy edges. They do serve beer, heads up.', 'smash burger'],
  ['u_sumaya', 'r_hodan', 5, 3 * D, 'Suqaar with bariis and a banana on the side. Perfect.', 'suqaar'],
  ['u_mohammed', 'r_wings', 4, 3.2 * D, 'Lemon pepper wet. Solid for game nights.', 'wings'],
  ['u_rahat', 'r_lahore', 4.5, 3.5 * D, 'Nihari on weekends only. Plan accordingly.', 'nihari'],
  ['u_bilal', 'r_noodle', 5, 4 * D, 'You can watch them pull the noodles. Beef soup is clean and deep.', 'beef noodle soup'],
  ['u_noor', 'r_yemeni', 4.5, 4.2 * D, 'Adeni chai alone is worth the trip. Mandi falls off the bone.', 'mandi'],
  ['u_ahmed', 'r_anatolia', 4.5, 4.5 * D, 'Adana kebab grilled over real coals. Pricey but a good date spot.', 'adana kebab'],
  ['u_yasa', 'r_chai', 4, 5 * D, 'Karak is sweet and strong. My new study spot.', 'karak chai'],
  ['u_moussa', 'r_birria', 4.5, 5.5 * D, 'Mulitas > tacos. Controversial, I know.', 'mulitas'],
  ['u_layla', 'r_zaatar', 4.5, 6 * D, 'Manakish straight from the oven on a Saturday morning.', "za'atar manakish"],
  ['u_mohammed', 'r_nashville', 3.5, 6.5 * D, 'Good, but Sunset does it better and closer.', 'nashville hot'],
  ['u_rahat', 'r_alnoor', 4, 7 * D, 'Shawarma plate is reliable. Fattoush could use more sumac.', 'shawarma'],
  ['u_omar', 'r_alnoor', 4.5, 7.5 * D, 'My default. Never misses.', 'shawarma'],
  ['u_omar', 'r_dhaka', 4, 9 * D, 'Haleem was the move.', 'haleem'],
  ['u_omar', 'r_wings', 3.5, 11 * D, 'Fine for a late night. Nothing special.', 'wings'],
  ['u_omar', 'r_kunafa', 5, 13 * D, undefined, 'kunafa'],
  ['u_hamza', 'r_sunset', 4.5, 8 * D, 'Tenders are underrated here.'],
  ['u_sumaya', 'r_teranga', 4.5, 8.5 * D, 'Yassa chicken, extra onions.'],
  ['u_bilal', 'r_seoul', 4, 9 * D, 'Halal KBBQ in K-town is rare. Galbi is good, banchan is better.', 'galbi'],
  ['u_noor', 'r_chai', 4.5, 9.5 * D, 'Best chai near USC, not close.'],
  ['u_ahmed', 'r_lahore', 4.5, 10 * D, 'Karahi for the table. Ask for it spicy.', 'karahi'],
  ['u_yasa', 'r_alnoor', 5, 10.5 * D, 'Garlic sauce. That’s the review.'],
  ['u_layla', 'r_anatolia', 4, 11 * D, 'Lahmacun was perfect. Service slow on Fridays.'],
  ['u_moussa', 'r_hodan', 4.5, 12 * D, 'Goat and rice for $14. Unreal.'],
  ['u_mohammed', 'r_smash', 4, 12.5 * D, 'Good burger. They serve alcohol, so heads up if that matters to you.'],
  ['u_rahat', 'r_yemeni', 5, 13 * D, 'Fahsa still bubbling at the table.'],
];

export const ratings: Rating[] = raw.map(([userId, restaurantId, score, when, review, dish], i) => ({
  id: `rt_${i}`,
  userId,
  restaurantId,
  score,
  review,
  dish,
  createdAt: ago(when),
  likes: users.filter((_, j) => (i * 7 + j * 3) % 5 === 0 && users[j].id !== userId).map((u) => u.id),
  comments:
    i === 0
      ? [
          { id: 'c0', userId: 'u_moussa', body: 'Going Thursday. Who’s in?', createdAt: ago(1.5 * H) },
          { id: 'c1', userId: 'u_ahmed', body: 'Consommé slaps fr', createdAt: ago(1 * H) },
        ]
      : i === 3
        ? [{ id: 'c2', userId: 'u_rahat', body: 'This is why I’m always tired.', createdAt: ago(12 * H) }]
        : [],
}));
