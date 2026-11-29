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
  muted: '#8C7B6F',
  faint: '#B5A698',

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

// 4pt grid, but with the odd half-step where the layout asks for it.
export const space = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 28, xxxl: 40 } as const;

export const radius = { sm: 6, md: 10, lg: 14, pill: 999 } as const;

/** Score tiers drive the colour of the score badge, like a grade. */
export function scoreTone(score: number) {
  if (score >= 4.5) return { fg: color.white, bg: color.maroon, ring: color.maroon };
  if (score >= 3.8) return { fg: color.maroon, bg: color.maroonTint, ring: color.maroon };
  if (score >= 3) return { fg: '#8A6420', bg: color.ochreTint, ring: color.ochre };
  return { fg: color.inkSoft, bg: color.sunken, ring: color.lineStrong };
}
