// Sufra design tokens ("D — Everyday", Nov 2026). White, greys and ONE accent, Sufra rust:
// logo, quick-action pills, score circles, links, active tab, badge and main buttons.
// Photos are the only other colour on screen.

export const color = {
  paper: '#FCFAF6',
  card: '#FCFAF6',
  sunken: '#F2EEE7', // search field, chips, quiet panels
  photo: '#EAE4DA', // empty photo slot
  line: '#E6E0D6',
  lineStrong: '#DED8CF', // outlined buttons and controls

  ink: '#191917',
  inkSoft: '#726D67',
  muted: '#726D67',
  faint: '#B9B5B0', // strokes only, never text

  maroon: '#743B29', // brand rust
  maroonDeep: '#5A2C1E',
  maroonTint: '#F2EEE7', // retired tint: maps to the neutral surface

  // No status colours: every legacy accent name points at rust or neutrals.
  great: '#743B29',
  greatInk: '#743B29',
  fine: '#743B29',
  fineInk: '#743B29',
  low: '#743B29',
  lowInk: '#743B29',
  ochre: '#743B29',
  ochreDeep: '#191917',
  ochreTint: '#F2EEE7',
  olive: '#191917',
  oliveTint: '#F2EEE7',
  avatar: '#EAE7E4', // neutral avatar fill, no per-person tints

  white: '#FFFFFF',
  mustard: '#E6B74F',
  mustardTint: '#F8EBC8',
} as const;

export const font = {
  display: 'Figtree_800ExtraBold',
  displayItalic: 'Figtree_400Regular',
  displayBold: 'Figtree_800ExtraBold',
  body: 'Figtree_400Regular',
  medium: 'Figtree_500Medium',
  semibold: 'Figtree_600SemiBold',
  bold: 'Figtree_700Bold',
  extrabold: 'Figtree_800ExtraBold',
  arabic: 'ReemKufi_700Bold',
  /** Archivo, 75% width, 800. Big numbers, names and label strips, always uppercase. */
  archivo: 'ArchivoCondensed_800',
  /** Fraunces bold italic: personal quotes in the recap. */
  quote: 'Fraunces_700Bold_Italic',
  mono: 'IBMPlexMono_400Regular',
  monoBold: 'IBMPlexMono_600SemiBold',
} as const;

// See DESIGN.md. 4px base, 8px rhythm.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

// 8 photos, 10 cards and buttons, 16 pills.
export const radius = { sm: 8, photo: 8, md: 10, lg: 10, pill: 16 } as const;

/** Screen padding. */
export const PAD = 16;

export type Tier = 'great' | 'fine' | 'low';
/** Score scale: great 4.5+, fine 3.0–4.4, low under 3. */
export const scoreTier = (score: number): Tier => (score >= 4.5 ? 'great' : score >= 3 ? 'fine' : 'low');

/** Every score is the same: a white circle with a 2px rust ring and a rust number. */
export function scoreTone(_score: number, _solid?: boolean) {
  return { fg: color.maroon, bg: color.white, ring: color.maroon };
}
