import { View } from 'react-native'
import { color, T } from '~/ui'

const CIRCLE: Record<string, { bg: string; border: string; text: string }> = {
  W: { bg: color.sky, border: color.sky, text: color.skyInk },
  D: { bg: '#22405f', border: '#22405f', text: color.text3 },
  L: { bg: 'transparent', border: color.red, text: color.redLight },
  '-': { bg: 'transparent', border: color.borderStrong, text: color.ghost },
}

const oldestFirst = (form: string) => [...form.padEnd(5, '-')].reverse()
const spoken = (chars: string[]) => `Form, oldest first: ${chars.filter((c) => c !== '-').join(' ') || 'no games'}`

/** Results as circles. `form` is newest first; the oldest shows on the left. */
export function FormCircles({ form, size = 22 }: { form: string; size?: number }) {
  const chars = oldestFirst(form)
  return (
    <View accessible accessibilityLabel={spoken(chars)} style={{ flexDirection: 'row', gap: size > 20 ? 5 : 4 }}>
      {chars.map((c, i) => {
        const look = CIRCLE[c] ?? CIRCLE['-']
        return (
          <View key={i} style={{ width: size, height: size, borderRadius: size / 2, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: look.bg, borderColor: look.border }}>
            <T weight="mono" size={size / 2} maxFontSizeMultiplier={1} style={{ color: look.text }}>{c === '-' ? '·' : c}</T>
          </View>
        )
      })}
    </View>
  )
}
