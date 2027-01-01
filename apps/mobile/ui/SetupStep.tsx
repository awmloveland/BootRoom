// The frame, buttons and player row every league-setup screen shares
// (components/new-league/StepShell.tsx and PlayerRow.tsx).
import { Stack } from 'expo-router'
import { useEffect } from 'react'
import { BackHandler, Image, Keyboard, Pressable, StyleSheet, View } from 'react-native'
import { alpha, Button, color, H, Icon, Label, Screen, T } from '~/ui'

const LOGO = require('../assets/logo.png')
const STEP_COUNT = 7

export function SetupStep({ n, eyebrow, title, sub, children, action, secondary, onBack, error }: {
  /** Which of the seven steps this is, for the line above the title. */
  n?: number
  eyebrow?: React.ReactNode
  title: React.ReactNode; sub: string; children?: React.ReactNode
  action?: { title: string; onPress: () => void; disabled?: boolean; busy?: boolean; outline?: boolean }
  secondary?: { title: string; onPress: () => void } | false
  /** Goes to the previous step instead of leaving setup. */
  onBack?: () => void
  error?: React.ReactNode
}) {
  useEffect(() => {
    if (!onBack) return
    const back = BackHandler.addEventListener('hardwareBackPress', () => { onBack(); return true })
    return () => back.remove()
  }, [onBack])

  return (
    <Screen>
      <Stack.Screen options={{
        gestureEnabled: !onBack,
        headerLeft: onBack && (() => (
          <Pressable accessibilityRole="button" accessibilityLabel="Previous step" hitSlop={12} onPress={onBack} style={s.back}><Icon name="arrow-left" size={22} tint={color.text} /></Pressable>
        )),
      }} />
      <View style={s.tile}><Image source={LOGO} style={s.logo} accessibilityIgnoresInvertColors /></View>
      <View style={{ alignItems: 'center', marginTop: 12 }}>
        {eyebrow ?? (
          <View style={s.step}>
            <View style={s.dash} />
            <Label size={9.5} tone="lime">{`Step ${n}/${STEP_COUNT}`}</Label>
          </View>
        )}
      </View>
      <View style={{ alignItems: 'center', marginTop: 8 }}>{typeof title === 'string' ? <Centred>{title}</Centred> : title}</View>
      <T size={14.5} tone="muted" center style={{ lineHeight: 22 }}>{sub}</T>
      <View style={{ marginTop: 12 }}>{children}</View>
      {action && (
        <Button title={action.title} kind={action.outline ? 'outline' : 'primary'} busy={action.busy} disabled={action.disabled} onPress={() => { Keyboard.dismiss(); action.onPress() }} style={s.action} />
      )}
      {error ? <T accessibilityLiveRegion="polite" size={13} tone="red" center style={{ lineHeight: 19 }}>{error}</T> : null}
      {secondary && (
        <Pressable accessibilityRole="button" hitSlop={10} onPress={secondary.onPress} style={s.secondary}>
          <T size={13.5} weight="medium" tone="muted">{secondary.title}</T>
        </Pressable>
      )}
    </Screen>
  )
}

const Centred = ({ children }: { children: string }) => (
  <T accessibilityRole="header" weight="heading" tone="text" size={24} center style={{ letterSpacing: -0.72, lineHeight: 28 }}>{children}</T>
)

/** One roster row: a name, a "You" badge, and a control on the right. */
export function SetupRow({ name, you, dashed, children }: { name: React.ReactNode; you?: boolean; dashed?: boolean; children?: React.ReactNode }) {
  return (
    <View style={[s.row, you && { borderColor: alpha(color.sky, 45) }, dashed && { borderStyle: 'dashed', borderColor: color.borderStrong }]}>
      <View style={s.name}>
        {typeof name === 'string' ? <T size={15} weight="medium" tone="text" numberOfLines={2} style={{ flexShrink: 1, paddingLeft: 10 }}>{name}</T> : name}
        {you && <View style={s.you}><Label size={8} track={0.14} tone="skyInk">You</Label></View>}
      </View>
      {children}
    </View>
  )
}

/** The larger text box setup uses. Pass as a Field's style. */
export const bigField = { minHeight: 50, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 16 } as const

const s = StyleSheet.create({
  back: { width: 32, height: 32, justifyContent: 'center', marginRight: 8 },
  tile: { alignSelf: 'center', marginTop: 12, width: 64, height: 64, borderRadius: 16, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center', boxShadow: '0 14px 36px rgba(0,0,0,.55)' },
  logo: { width: 36, height: 36 },
  step: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dash: { width: 18, height: 2, backgroundColor: color.lime },
  action: { minHeight: 50, borderRadius: 8, marginTop: 12 },
  secondary: { alignSelf: 'center', paddingVertical: 6 },
  row: { minHeight: 50, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 6, paddingVertical: 5 },
  name: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8 },
  you: { borderRadius: 3, backgroundColor: color.sky, paddingHorizontal: 6, paddingVertical: 3 },
})
