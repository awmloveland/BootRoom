import { useState } from 'react'
import { StyleSheet, TextInput, View } from 'react-native'
import { alpha, color, Num, radius } from '~/ui'

const LENGTH = 6

/** Six boxes for an emailed code. One see-through field lies over them, so pasting and the phone's own code suggestion work. */
export function CodeField({ value, onChange, wrong, disabled }: { value: string; onChange: (code: string) => void; wrong?: boolean; disabled?: boolean }) {
  const [focused, setFocused] = useState(false)
  return (
    <View>
      <View accessible={false} importantForAccessibility="no-hide-descendants" style={{ flexDirection: 'row', gap: 8 }}>
        {Array.from({ length: LENGTH }, (_, i) => {
          const next = focused && i === value.length
          return (
            <View key={i} style={[s.box, i < value.length && { borderColor: '#3b5f8f' }, next && { borderColor: color.sky }, wrong && s.wrong]}>
              {next ? <View style={s.caret} /> : <Num size={26} maxFontSizeMultiplier={1}>{value[i] ?? ''}</Num>}
            </View>
          )
        })}
      </View>
      <TextInput
        accessibilityLabel="6-digit code"
        value={value}
        onChangeText={(v) => onChange(v.replace(/\D/g, '').slice(0, LENGTH))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        editable={!disabled}
        autoFocus
        caretHidden
        keyboardType="number-pad"
        keyboardAppearance="dark"
        textContentType="oneTimeCode"
        autoComplete="one-time-code"
        style={s.input}
      />
    </View>
  )
}

const s = StyleSheet.create({
  box: { flex: 1, height: 62, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.tile, backgroundColor: color.surface2 },
  wrong: { borderColor: color.red, backgroundColor: alpha(color.red, 10) },
  caret: { width: 2, height: 26, backgroundColor: color.sky },
  // Nearly invisible rather than fully, or iOS will not take a tap on it.
  input: { ...StyleSheet.absoluteFill, opacity: 0.02, color: 'transparent', fontSize: 16 },
})
