import { View } from 'react-native'
import { color, T } from '~/ui'

const LETTER: Record<string, string> = { W: color.sky, D: color.muted, L: color.red, '-': color.dim }

/** Results as the website's coloured letters. `form` is newest first; the oldest shows on the left. */
export function FormLetters({ form, size = 12 }: { form: string; size?: number }) {
  const chars = [...form.padEnd(5, '-')].reverse()
  return (
    <View accessible accessibilityLabel={`Form, oldest first: ${chars.filter((c) => c !== '-').join(' ') || 'no games'}`} style={{ flexDirection: 'row', gap: 6 }}>
      {chars.map((c, i) => <T key={i} weight="mono" size={size} maxFontSizeMultiplier={1.2} style={{ lineHeight: size * 1.25, color: LETTER[c] ?? color.ghost }}>{c === '-' ? '·' : c}</T>)}
    </View>
  )
}
