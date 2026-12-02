export type Slaughter = 'hand' | 'machine';

/** `null` means we haven't confirmed it yet. Never guess. */
export type HalalInfo = {
  /**
   * certified: a named certifier approved it.
   * team: the Sufra team confirmed it with the restaurant.
   * listed: the restaurant says it's fully halal (public listings); Sufra
   *         hasn't verified it yet. Every launch listing starts here.
   */
  path: 'certified' | 'team' | 'listed';
  certifier?: string;
  /** Team-verified places: the meat distributor Sufra confirmed. */
  distributor?: string;
  /** ISO month the info was last checked, e.g. "2026-11" */
  verifiedAt: string;
  zabiha: boolean | null;
  slaughter: Slaughter | null;
  servesAlcohol: boolean | null;
  servesPork: boolean | null;
  /**
   * Cross-contamination risk: true when halal food shares grills, fryers or utensils with
   * non-halal food; false when the kitchen keeps them apart (or has nothing non-halal).
   */
  crossContamination: boolean | null;
  note?: string;
  /** Where the halal info comes from. */
  source: { label: string; url: string };
};

export type Restaurant = {
  id: string;
  name: string;
  cuisine: string;
  /** Neighborhood for curated LA places, "City, ST" for imported ones. */
  neighborhood: string;
  address: string;
  /** Unknown for certifier-imported places. */
  price?: 1 | 2 | 3;
  lat: number;
  lng: number;
  /** A real photo of the place (e.g. its storefront), with who took it. */
  cover?: { uri: string; credit: string };
  /** Dishes people search for. Searching "birria" should find birria. */
  dishes: string[];
  halal: HalalInfo;
  /** Seeds the plate artwork shown where a photo would go. */
  motif: 'grill' | 'taco' | 'bowl' | 'flatbread' | 'burger' | 'sweet' | 'noodle' | 'chicken';
};

export type User = {
  /** Profile photo the person uploaded (an `own:` key or a file uri). No photo: initials. */
  avatarUri?: string;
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
  /** How many times they've been, counting this one. */
  visits?: number;
  /** Friends they went with (user ids). */
  withIds?: string[];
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

export type HalalFilter = 'zabiha' | 'nonZabiha' | 'hand' | 'machine' | 'noAlcohol' | 'noPork' | 'noCross';

/** Where a place's halal status comes from, for the "who do you trust" question. */
export type TrustSource = 'HMS' | 'HFSAA' | 'otherCertifier' | 'team' | 'restaurant';

/** A person's halal standard, from the questionnaire. Each `true` is a hard requirement. */
export type HalalPrefs = {
  zabihaOnly: boolean;
  handSlaughterOnly: boolean;
  noPork: boolean;
  /** No alcohol on site, wine included. */
  noAlcohol: boolean;
  noCrossContamination: boolean;
  /** Sources whose word you accept. A place from any other source is left out. */
  trust: TrustSource[];
  /** Also hide places where a fact you care about isn't confirmed yet. */
  strict: boolean;
};

/** A list someone made. "Want to try" is built in and isn't one of these. */
export type PlaceList = {
  id: string;
  ownerId: string;
  name: string;
  description?: string;
  /** private: only the owner. shared: the owner and the friends in `collaborators`. */
  privacy: 'private' | 'shared';
  collaborators: string[];
  placeIds: string[];
  createdAt: string;
};
