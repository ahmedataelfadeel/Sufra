// Which drawn dish goes on a plate when the meal has no photo of its own. A user's own photo
// of the meal always wins over the drawing.
import type { Restaurant } from './types';

export type DishKind = 'koobideh' | 'lamb_kebab' | 'biryani' | 'quesataco' | 'popcorn_chicken' | 'shawarma_plate' | 'musakhan';

/**
 * The drawing closest to what was ordered, falling back to the kind of spot. Returns nothing
 * when no drawing is close enough (a burger is never shown as biryani): the plate stays plain.
 */
export function dishFor(dish: string | undefined, motif?: Restaurant['motif']): DishKind | undefined {
  const d = (dish ?? '').toLowerCase();
  if (/koobideh|kubideh|kofta|kafta/.test(d)) return 'koobideh';
  if (/shawarma|gyro/.test(d)) return 'shawarma_plate';
  if (/kebab|kabob|kabab|shish|tikka|skewer|tandoori/.test(d)) return 'lamb_kebab';
  if (/biryani|rice|pulao|mandi|kabsa/.test(d)) return 'biryani';
  if (/taco|quesa|birria|mulita/.test(d)) return 'quesataco';
  if (/musakhan|msakhan/.test(d)) return 'musakhan';
  if (/chicken|wings|tenders|fried/.test(d)) return 'popcorn_chicken';
  if (d) return undefined;
  switch (motif) {
    case 'grill':
      return 'lamb_kebab';
    case 'taco':
      return 'quesataco';
    case 'bowl':
      return 'biryani';
    case 'chicken':
      return 'popcorn_chicken';
    default:
      return undefined;
  }
}
