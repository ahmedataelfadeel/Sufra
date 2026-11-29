export type Slaughter = 'hand' | 'machine';

export type HalalInfo = {
  /** How the listing got onto Sufra. Nothing else is ever listed. */
  path: 'certified' | 'team';
  certifier?: string;
  /** ISO month, e.g. "2026-11" */
  verifiedAt: string;
  zabiha: boolean;
  slaughter: Slaughter;
  servesAlcohol: boolean;
  servesPork: boolean;
  note?: string;
};

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  neighborhood: string;
  address: string;
  price: 1 | 2 | 3;
  lat: number;
  lng: number;
  /** Dishes people search for. Searching "birria" should find birria. */
  dishes: string[];
  halal: HalalInfo;
  /** Seeds the plate artwork shown where a photo would go. */
  motif: 'grill' | 'taco' | 'bowl' | 'flatbread' | 'burger' | 'sweet' | 'noodle' | 'chicken';
};

export type User = {
  id: string;
  name: string;
  handle: string;
  school: string;
  year?: string;
  bio?: string;
  /** Avatar background, picked per person rather than generated. */
  tint: string;
};

export type Rating = {
  id: string;
  userId: string;
  restaurantId: string;
  score: number; // 1–5, halves allowed
  review?: string;
  dish?: string;
  photoUri?: string;
  createdAt: string; // ISO
  likes: string[]; // user ids
  comments: Comment[];
};

export type Comment = {
  id: string;
  userId: string;
  body: string;
  createdAt: string;
};

export type HalalFilter = 'zabiha' | 'nonZabiha' | 'hand' | 'machine' | 'noAlcohol' | 'noPork' | 'certified';
