// Sufra design tokens. Palette pulled from the pitch deck: a warm maroon,
// an ochre gold and a cream "paper". Everything else is a tint of ink.

export const color = {
  paper: '#FBF7F1',
  card: '#FFFFFF',
  sunken: '#F3ECE2',
  line: '#E8DDCF',
  lineStrong: '#D8C9B6',

  ink: '#231713',
  inkSoft: '#5B4A40',
  muted: '#736256', // 4.7:1 or better on every surface
  ochreDeep: '#7A5716', // text on ochreTint
  faint: '#B5A698', // strokes and fills only, never text

  maroon: '#7C2D1E',
  maroonDeep: '#5E2116',
  maroonTint: '#F4E4DE',
  ochre: '#B9852B',
  ochreTint: '#F6EBD6',
  olive: '#5F6B3A',
  oliveTint: '#E9ECDD',

  white: '#FFFFFF',
} as const;

export const font = {
  display: 'Fraunces_600SemiBold',
  displayItalic: 'Fraunces_500Medium_Italic',
  displayBold: 'Fraunces_700Bold',
  body: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
} as const;

// See DESIGN.md. 4px base, 8px rhythm.
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32, huge: 48 } as const;

export const radius = { sm: 8, md: 12, lg: 16, pill: 999 } as const;

/** Score tiers drive the colour of the score badge, like a grade. */
export function scoreTone(score: number) {
  if (score >= 4.5) return { fg: color.white, bg: color.maroon, ring: color.maroon };
  if (score >= 3.8) return { fg: color.maroon, bg: color.maroonTint, ring: color.maroon };
  if (score >= 3) return { fg: color.ochreDeep, bg: color.ochreTint, ring: color.ochre };
  return { fg: color.inkSoft, bg: color.sunken, ring: color.lineStrong };
}
