// The base pieces every screen is built from.
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet,
  Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewStyle,
} from 'react-native'
import { useState } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { DotField } from './Glow'
import { Icon } from './Icon'
import { alpha, color, font, radius } from './theme'

export { alpha, cardShadow, color, font, radius } from './theme'
export { Icon, type IconName } from './Icon'

export type ScrollHandle = React.ComponentRef<typeof ScrollView>
export type Tone = Exclude<keyof typeof color, 'teamA' | 'teamB'>

export function T({ tone = 'text2', size = 14, weight = 'body', center, style, ...props }:
  TextProps & { tone?: Tone; size?: number; weight?: keyof typeof font; center?: boolean }) {
  return <Text {...props} style={[{ color: color[tone], fontSize: size, fontFamily: font[weight], textAlign: center ? 'center' : undefined }, style]} />
}

export function H({ children, size = 22 }: { children: React.ReactNode; size?: number }) {
  return <T accessibilityRole="header" weight="heading" tone="text" size={size} style={{ letterSpacing: size * -0.03 }}>{children}</T>
}

/** Small mono capitals: headings above cards, badges, meta lines. `track` is letter spacing in em. */
export function Label({ children, tone = 'faint', size = 9, track = 0.18, weight = 'mono', style, ...props }:
  TextProps & { children: React.ReactNode; tone?: Tone; size?: number; track?: number; weight?: 'mono' | 'monoRegular'; style?: StyleProp<TextStyle> }) {
  // These sit in tight rows and tables, so very large text settings are capped.
  return (
    <T maxFontSizeMultiplier={1.4} {...props} weight={weight} tone={tone} size={size} style={[{ letterSpacing: size * track, textTransform: 'uppercase' }, style]}>
      {children}
    </T>
  )
}

export function Screen({ children, refreshing, onRefresh, footer, plain, scrollRef, keyboardOffset = 90 }:
  { /** Height of a native title bar above the screen. */ keyboardOffset?: number; scrollRef?: React.Ref<ScrollHandle>; children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; footer?: React.ReactNode; plain?: boolean }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={s.fill} behavior="padding" keyboardVerticalOffset={keyboardOffset}>
      <ScrollView
        ref={scrollRef}
        style={s.fill}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[s.content, { paddingBottom: footer ? 16 : insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.sky} colors={[color.sky]} progressBackgroundColor={color.surface2} /> : undefined}
      >
        {!plain && <DotField />}
        {children}
      </ScrollView>
      {footer ? <View style={[s.footer, { paddingBottom: insets.bottom + 8 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  )
}

export function Card({ children, style, onPress, label }:
  { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={[s.card, style]}>{children}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.card, pressed && s.cardPressed, style]}>
      {children}
    </Pressable>
  )
}

export function Row({ children, style, gap = 8 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[s.row, { gap }, style]}>{children}</View>
}

const BUTTON_TEXT = { primary: color.skyInk, outline: color.text3, accent: color.skyLight, danger: color.red, quiet: color.muted }

/** The website's button: 40 high, or 32 when `small`. hitSlop makes up the 44pt touch area. */
export function Button({ title, onPress, kind = 'primary', disabled, busy, small, icon, label, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'outline' | 'accent' | 'danger' | 'quiet'
  disabled?: boolean; busy?: boolean; small?: boolean; icon?: React.ReactNode
  /** Read out in place of the title. */
  label?: string; style?: StyleProp<ViewStyle>
}) {
  const off = disabled || busy
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label ?? title}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      hitSlop={small ? 6 : 2}
      style={({ pressed }) => [s.button, small && s.small, s[kind], off && s.off, pressed && (kind === 'primary' ? s.primaryPressed : s.pressed), style]}
    >
      {busy ? (
        <ActivityIndicator color={kind === 'primary' ? color.skyInk : color.sky} />
      ) : (
        <View style={s.label}>
          {icon}
          <T weight="heading" size={small ? 12 : 13} center style={{ color: BUTTON_TEXT[kind], flexShrink: 1 }}>{title}</T>
        </View>
      )}
    </Pressable>
  )
}

export function Field({ label, style, onFocus, onBlur, ...props }: TextInputProps & { label?: string }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      {label ? <Label>{label}</Label> : null}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={color.ghost}
        keyboardAppearance="dark"
        selectionColor={color.sky}
        {...props}
        onFocus={(e) => { setFocused(true); onFocus?.(e) }}
        onBlur={(e) => { setFocused(false); onBlur?.(e) }}
        style={[s.field, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, focused && { borderColor: color.sky }, style]}
      />
    </View>
  )
}

/** A row of choices where one is picked: years, sort orders, filters. */
export function Chips<V extends string>({ options, value, onChange }:
  { options: { value: V; label: string }[]; value: V; onChange: (value: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 6 }}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          hitSlop={{ top: 6, bottom: 6 }}
          style={[s.chip, o.value === value && s.chipOn]}
        >
          <Label size={10} track={0.14} tone={o.value === value ? 'skyLight' : 'muted'}>{o.label}</Label>
        </Pressable>
      ))}
    </ScrollView>
  )
}

export function Notice({ children, tone = 'muted' }: { children: React.ReactNode; tone?: Tone }) {
  return children ? <T accessibilityLiveRegion="polite" tone={tone} size={13} center>{children}</T> : null
}

/** What a screen shows before its first data: a spinner, or why there is none. */
export function Pending({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <View style={s.pending}>
      {error ? (
        <>
          <Notice tone="red">{error}</Notice>
          <Button kind="outline" title="Try again" onPress={onRetry} />
        </>
      ) : (
        <ActivityIndicator color={color.sky} accessibilityLabel="Loading" />
      )}
    </View>
  )
}

/** A panel that slides up over the screen, for forms and pickers. */
export function Sheet({ visible, title, meta, onClose, children, footer }:
  { visible: boolean; title: string; meta?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.fill, { backgroundColor: color.surface }]}>
        {/* A page sheet covers the status bar on Android, but not on iOS. */}
        <Row style={[s.sheetHead, Platform.OS === 'android' && { paddingTop: insets.top + 14 }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <T accessibilityRole="header" weight="heading" tone="text" size={16} style={{ letterSpacing: -0.32 }}>{title}</T>
            {meta ? <Label weight="monoRegular" size={9.5} track={0.14}>{meta}</Label> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Close" onPress={onClose} hitSlop={12} style={({ pressed }) => [s.close, pressed && s.pressed]}>
            <Icon name="x" size={18} stroke={2.2} />
          </Pressable>
        </Row>
        <Screen plain footer={footer}>{children}</Screen>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 12, gap: 8, borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2 },
  card: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  cardPressed: { borderColor: color.borderActive },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { minHeight: 40, borderRadius: radius.control, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 7 },
  small: { minHeight: 32, paddingHorizontal: 12 },
  primary: { backgroundColor: color.sky },
  primaryPressed: { backgroundColor: color.skyLight },
  outline: { borderColor: color.borderStrong },
  accent: { borderColor: color.sky },
  danger: { borderColor: alpha(color.red, 40) },
  quiet: {},
  off: { opacity: 0.5 },
  pressed: { opacity: 0.7 },
  field: { backgroundColor: color.surface2, borderColor: color.border, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 12, paddingVertical: 10, color: color.text, fontSize: 16, fontFamily: font.body },
  chip: { minHeight: 32, justifyContent: 'center', borderRadius: 16, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, paddingHorizontal: 16 },
  chipOn: { borderColor: alpha(color.sky, 50), backgroundColor: alpha(color.sky, 12) },
  pending: { padding: 32, gap: 12, alignItems: 'stretch' },
  sheetHead: { paddingHorizontal: 20, paddingVertical: 14, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  close: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
})
