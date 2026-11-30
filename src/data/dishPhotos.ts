// Real photos of the dishes, for meals that have no photo of their own yet. These are openly
// licensed pictures from Wikimedia Commons, credited wherever they're shown. A user's own
// photo of the meal always wins over these.
import type { Restaurant } from './types';

export type DishPhoto = { src: number; by: string; license: string };

const P = {
  koobideh: { src: require('../../assets/dishes/koobideh.webp'), by: 'Anagoria', license: 'CC BY-SA 4.0' },
  lamb_kebab: { src: require('../../assets/dishes/lamb_kebab.webp'), by: 'E4024', license: 'CC BY-SA 4.0' },
  biryani: { src: require('../../assets/dishes/biryani.webp'), by: 'Chinchu.c', license: 'CC BY-SA 4.0' },
  quesataco: { src: require('../../assets/dishes/quesataco.webp'), by: 'T.Tseng', license: 'CC BY 2.0' },
  popcorn_chicken: { src: require('../../assets/dishes/popcorn_chicken.webp'), by: 'Gunjan Kayarkar', license: 'CC BY 4.0' },
  shawarma_plate: { src: require('../../assets/dishes/shawarma_plate.webp'), by: 'CrunchySkies', license: 'CC BY-SA 3.0' },
  musakhan: { src: require('../../assets/dishes/musakhan.webp'), by: 'Kokaly', license: 'CC BY-SA 3.0' },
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

export const credit = (p: DishPhoto) => `Photo: ${p.by} · Wikimedia Commons · ${p.license}`;
