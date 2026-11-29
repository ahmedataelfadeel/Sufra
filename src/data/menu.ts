// Demo ordering. Sufra doesn't have restaurants' real menus or prices yet, so this builds a
// sample menu from the dishes a place is known for, with placeholder prices. Every screen that
// shows it says so. Real menus would come from the restaurant or an ordering partner.
import type { Restaurant } from './types';

export type MenuItem = { id: string; name: string; price: number; section: 'Mains' | 'Sides' | 'Drinks' };

function hash(s: string) {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0;
  return h;
}

const cap = (s: string) => s.replace(/\b\w/g, (c) => c.toUpperCase());

/** A small sample menu: the place's known dishes as mains, plus a side and a drink. */
export function demoMenu(r: Restaurant): MenuItem[] {
  const base = r.price === 3 ? 22 : r.price === 1 ? 10 : 15;
  const mains: MenuItem[] = r.dishes
    .filter((d) => d.toLowerCase() !== r.cuisine.toLowerCase())
    .slice(0, 6)
    .map((d, i) => ({ id: `m${i}`, name: cap(d), price: base + (hash(r.id + d) % 6) - 0.01, section: 'Mains' }));
  if (mains.length === 0) mains.push({ id: 'm0', name: `${r.cuisine} plate`, price: base - 0.01, section: 'Mains' });
  return [...mains, { id: 's0', name: 'Side of rice', price: 3.99, section: 'Sides' }, { id: 'd0', name: 'Soft drink', price: 2.49, section: 'Drinks' }];
}

export const DELIVERY_FEE = 2.99;
export const SERVICE_RATE = 0.05;

export const money = (n: number) => '$' + n.toFixed(2);

export function orderTotals(items: { price: number; qty: number }[], mode: 'pickup' | 'delivery') {
  const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
  const service = Math.round(subtotal * SERVICE_RATE * 100) / 100;
  const delivery = mode === 'delivery' && subtotal > 0 ? DELIVERY_FEE : 0;
  return { subtotal, service, delivery, total: subtotal + service + delivery };
}

/** Search links out to real ordering apps. They open a search, not a specific store. */
export function orderLinks(r: Restaurant) {
  const q = encodeURIComponent(r.name + ' ' + r.neighborhood);
  return [
    { label: 'DoorDash', url: 'https://www.doordash.com/search/store/' + encodeURIComponent(r.name) + '/' },
    { label: 'Uber Eats', url: 'https://www.ubereats.com/search?q=' + encodeURIComponent(r.name) },
    { label: 'Google Maps', url: 'https://www.google.com/maps/search/?api=1&query=' + q },
  ];
}
