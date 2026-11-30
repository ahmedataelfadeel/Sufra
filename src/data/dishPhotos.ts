// Real photos of the dishes, for meals that have no photo of their own yet. All are public
// domain (CC0) from Wikimedia Commons, so no credit is needed. A user's own photo of the meal
// always wins over these.
import type { Restaurant } from './types';

/** `zoom` trims a photo's edges where something other than food crept in. */
export type DishPhoto = { src: number; zoom?: number };

const P = {
  koobideh: { src: require('../../assets/dishes/koobideh.webp') },
  lamb_kebab: { src: require('../../assets/dishes/lamb_kebab.webp') },
  biryani: { src: require('../../assets/dishes/biryani.webp') },
  quesataco: { src: require('../../assets/dishes/quesataco.webp'), zoom: 1.24 },
  popcorn_chicken: { src: require('../../assets/dishes/popcorn_chicken.webp') },
  shawarma_plate: { src: require('../../assets/dishes/shawarma_plate.webp') },
  musakhan: { src: require('../../assets/dishes/musakhan.webp') },
} satisfies Record<string, DishPhoto>;

/**
 * The photo closest to what was ordered, falling back to the kind of spot. Returns nothing
 * when no photo is close enough (a burger is never shown as biryani): the plate stays plain.
 */
export function dishPhoto(dish: string | undefined, motif?: Restaurant['motif']): DishPhoto | undefined {
  const d = (dish ?? '').toLowerCase();
  if (/koobideh|kubideh|kofta|kafta/.test(d)) return P.koobideh;
  if (/shawarma|gyro/.test(d)) return P.shawarma_plate;
  if (/kebab|kabob|kabab|shish|tikka|skewer|tandoori/.test(d)) return P.lamb_kebab;
  if (/biryani|rice|pulao|mandi|kabsa/.test(d)) return P.biryani;
  if (/taco|quesa|birria|mulita/.test(d)) return P.quesataco;
  if (/musakhan|msakhan/.test(d)) return P.musakhan;
  if (/chicken|wings|tenders|fried/.test(d)) return P.popcorn_chicken;
  if (d) return undefined;
  switch (motif) {
    case 'grill':
      return P.lamb_kebab;
    case 'taco':
      return P.quesataco;
    case 'bowl':
      return P.biryani;
    case 'chicken':
      return P.popcorn_chicken;
    default:
      return undefined;
  }
}
