// Sufra design tokens (restyle, Nov 2026). White page, warm-grey surfaces, one border colour.
// Brand rust is only for the logo, text links and the centre + button.

export const color = {
  paper: '#FFFFFF',
  card: '#FFFFFF',
  sunken: '#F5F4F2', // chips, inputs, quiet panels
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

  // Score scale
  great: '#2F7A52',
  greatInk: '#1E5E3C',
  fine: '#C98A1B',
  fineInk: '#7A5205',
  low: '#B4472F',
  lowInk: '#8E3624',

  // Legacy names, pointed at the new scale
  ochre: '#C98A1B',
  ochreDeep: '#7A5205',
  ochreTint: '#F5F4F2',
  olive: '#2F7A52',
  oliveTint: '#F5F4F2',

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

/** Ring (white circle, coloured ring) by default; solid fills by tier. White on amber is 2.6:1, so fine uses dark text. */
export function scoreTone(score: number, solid?: boolean) {
  const t = scoreTier(score);
  const ring = { great: color.great, fine: color.fine, low: color.low }[t];
  if (solid) return { fg: t === 'fine' ? color.ink : color.white, bg: ring, ring };
  return { fg: { great: color.greatInk, fine: color.fineInk, low: color.lowInk }[t], bg: color.white, ring };
}
