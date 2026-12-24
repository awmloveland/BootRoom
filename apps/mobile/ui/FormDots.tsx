import { View } from 'react-native'
import { color, T } from '~/ui'

const STYLE: Record<string, { bg: string; border: string; text: string }> = {
  W: { bg: color.sky, border: color.sky, text: color.skyInk },
  D: { bg: '#22405f', border: '#22405f', text: color.muted },
  L: { bg: 'transparent', border: color.red, text: color.red },
  '-': { bg: 'transparent', border: color.borderStrong, text: color.ghost },
}

/** Last five results. `form` is newest first; oldest shows on the left, as on the website. */
export function FormDots({ form }: { form: string }) {
  const chars = [...form.padEnd(5, '-')].reverse()
  return (
    <View accessible accessibilityLabel={`Form: ${chars.join(' ')}`} style={{ flexDirection: 'row', gap: 4 }}>
      {chars.map((c, i) => {
        const s = STYLE[c] ?? STYLE['-']
        return (
          <View key={i} style={{ width: 20, height: 20, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: s.bg, borderColor: s.border }}>
            <T weight="mono" size={9} style={{ color: s.text }}>{c === '-' ? '' : c}</T>
          </View>
        )
      })}
    </View>
  )
}
