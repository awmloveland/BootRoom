import { View } from 'react-native'
import { color, T } from '~/ui'

export const FORM_TINT: Record<string, string> = { W: color.sky, D: color.muted, L: color.red, '-': color.dim }

const CIRCLE: Record<string, { bg: string; border: string; text: string }> = {
  W: { bg: color.sky, border: color.sky, text: color.skyInk },
  D: { bg: '#22405f', border: '#22405f', text: color.muted },
  L: { bg: 'transparent', border: color.red, text: color.red },
  '-': { bg: 'transparent', border: color.borderStrong, text: color.ghost },
}

const oldestFirst = (form: string) => [...form.padEnd(5, '-')].reverse()
const spoken = (chars: string[]) => `Form, oldest first: ${chars.filter((c) => c !== '-').join(' ') || 'no games'}`

/** Last five results as letters. `form` is newest first; oldest shows on the left. */
export function FormDots({ form, size = 11, gap = 5 }: { form: string; size?: number; gap?: number }) {
  const chars = oldestFirst(form)
  return (
    <View accessible accessibilityLabel={spoken(chars)} style={{ flexDirection: 'row', gap }}>
      {chars.map((c, i) => (
        <T key={i} weight="mono" size={size} maxFontSizeMultiplier={1.4} style={{ color: FORM_TINT[c] ?? color.ghost }}>{c === '-' ? '·' : c}</T>
      ))}
    </View>
  )
}

/** The same results as circles, for an open player card. */
export function FormCircles({ form }: { form: string }) {
  const chars = oldestFirst(form)
  return (
    <View accessible accessibilityLabel={spoken(chars)} style={{ flexDirection: 'row', gap: 5 }}>
      {chars.map((c, i) => {
        const look = CIRCLE[c] ?? CIRCLE['-']
        return (
          <View key={i} style={{ width: 22, height: 22, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: look.bg, borderColor: look.border }}>
            <T weight="mono" size={9} maxFontSizeMultiplier={1.2} style={{ color: look.text }}>{c === '-' ? '·' : c}</T>
          </View>
        )
      })}
    </View>
  )
}
