// Sufra design tokens (Beli-style restyle, Nov 2026). Mostly white, ONE accent: Sufra rust,
// for the logo, quick-action pills, score rings, links and the centre + button. Photos are
// the only other colour on screen.

export const color = {
  paper: '#FFFFFF',
  card: '#FFFFFF',
  sunken: '#F3F2F0', // search field, chips, quiet panels
  photo: '#ECEAE6', // empty photo slot
  line: '#E7E5E2',
  lineStrong: '#E7E5E2',

  ink: '#1A1918',
  inkSoft: '#6B6864',
  muted: '#6B6864',
  faint: '#B9B5B0', // strokes only, never text

  maroon: '#7A2E1D', // brand rust
  maroonDeep: '#5E2216',
  maroonTint: '#F5F4F2', // retired tint: maps to the neutral surface

  // No status colours: every legacy accent name points at rust or neutrals.
  great: '#7A2E1D',
  greatInk: '#7A2E1D',
  fine: '#7A2E1D',
  fineInk: '#7A2E1D',
  low: '#7A2E1D',
  lowInk: '#7A2E1D',
  ochre: '#7A2E1D',
  ochreDeep: '#1A1918',
  ochreTint: '#F3F2F0',
  olive: '#1A1918',
  oliveTint: '#F3F2F0',
  avatar: '#ECEAE6', // neutral avatar fill, no per-person tints

  white: '#FFFFFF',
} as const;

export const font = {
  display: 'HankenGrotesk_700Bold',
  displayItalic: 'HankenGrotesk_400Regular',
  displayBold: 'HankenGrotesk_800ExtraBold',
  body: 'HankenGrotesk_400Regular',
  medium: 'HankenGrotesk_500Medium',
  semibold: 'HankenGrotesk_600SemiBold',
  bold: 'HankenGrotesk_700Bold',
  extrabold: 'HankenGrotesk_800ExtraBold',
  arabic: 'ReemKufi_600SemiBold',
} as const;

// See DESIGN.md. 4px base, 8px rhythm.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 14, pill: 999 } as const; // lg: cards and photos

export type Tier = 'great' | 'fine' | 'low';
/** Score scale: great 4.5+, fine 3.0–4.4, low under 3. */
export const scoreTier = (score: number): Tier => (score >= 4.5 ? 'great' : score >= 3 ? 'fine' : 'low');

/** Every score is the same: a white circle with a 2px rust ring and a rust number. */
export function scoreTone(_score: number, _solid?: boolean) {
  return { fg: color.maroon, bg: color.white, ring: color.maroon };
}
