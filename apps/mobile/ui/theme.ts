// The website's tokens (app/globals.css and the palette in CLAUDE.md).
export const color = {
  bg: '#060b14', surface: '#0a1421', surface2: '#0c1728', surface3: '#101d31',
  border: '#1b2c46', borderSoft: '#17263c', borderStrong: '#223a5c', borderActive: '#2c4a72',
  text: '#f4f9ff', text2: '#dff1ff', text3: '#cfe0f4', muted: '#8ba4c4', faint: '#6f88a8', ghost: '#4f688a',
  sky: '#38bdf8', skyLight: '#7dd3fc', skyInk: '#05101d',
  violet: '#a78bfa', violetLight: '#c4b5fd', violetText: '#efeaff',
  lime: '#bef264', limeInk: '#0d1a05', red: '#e2686f', amber: '#f5c04a', warning: '#fbbf24',
  draw: '#3d5578', dim: '#2f4a70',
  teamA: 'rgba(8,47,73,.55)', teamB: 'rgba(46,16,101,.45)',
}

export const font = {
  heading: 'SpaceGrotesk_700Bold',
  headingMedium: 'SpaceGrotesk_500Medium',
  body: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  medium: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  mono: 'IBMPlexMono_700Bold',
  monoRegular: 'IBMPlexMono_400Regular',
}

/** Corner sizes: controls, cards, dialogs. */
export const radius = { control: 4, card: 12, dialog: 14 }

/** The website's shadow on open and featured cards. */
export const cardShadow = '0 18px 44px rgba(0,0,0,.42)'

/** A palette colour with Tailwind's /NN opacity: alpha(color.sky, 12). */
export function alpha(hex: string, percent: number): string {
  return `${hex}${Math.round((percent / 100) * 255).toString(16).padStart(2, '0')}`
}
