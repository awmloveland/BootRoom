// The base pieces every screen is built from.
import {
  ActivityIndicator, KeyboardAvoidingView, Modal, Platform, Pressable, RefreshControl, ScrollView, StyleSheet,
  Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type ViewStyle,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { color, font } from './theme'

export { color, font } from './theme'

type Tone = 'text' | 'text2' | 'muted' | 'faint' | 'sky' | 'violet' | 'lime' | 'red' | 'amber'

export function T({ tone = 'text2', size = 14, weight = 'body', center, style, ...props }:
  TextProps & { tone?: Tone; size?: number; weight?: keyof typeof font; center?: boolean }) {
  return <Text {...props} style={[{ color: color[tone], fontSize: size, fontFamily: font[weight], textAlign: center ? 'center' : undefined }, style]} />
}

export function H({ children }: { children: React.ReactNode }) {
  return <T accessibilityRole="header" weight="heading" tone="text" size={22}>{children}</T>
}

/** The small capitals heading above a card. */
export function Label({ children, tone = 'faint' }: { children: React.ReactNode; tone?: Tone }) {
  return <T weight="mono" tone={tone} size={10} style={{ letterSpacing: 1.6, textTransform: 'uppercase' }}>{children}</T>
}

export function Screen({ children, refreshing, onRefresh, footer }:
  { children: React.ReactNode; refreshing?: boolean; onRefresh?: () => void; footer?: React.ReactNode }) {
  const insets = useSafeAreaInsets()
  return (
    <KeyboardAvoidingView style={s.fill} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <ScrollView
        style={s.fill}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={[s.content, { paddingBottom: footer ? 16 : insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={color.sky} /> : undefined}
      >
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
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.card, pressed && s.pressed, style]}>
      {children}
    </Pressable>
  )
}

export function Row({ children, style, gap = 8 }: { children: React.ReactNode; style?: StyleProp<ViewStyle>; gap?: number }) {
  return <View style={[s.row, { gap }, style]}>{children}</View>
}

export function Button({ title, onPress, kind = 'primary', disabled, busy, small, icon, style }: {
  title: string; onPress: () => void; kind?: 'primary' | 'outline' | 'danger' | 'quiet'
  disabled?: boolean; busy?: boolean; small?: boolean; icon?: React.ReactNode; style?: StyleProp<ViewStyle>
}) {
  const off = disabled || busy
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      hitSlop={small ? 8 : 0}
      style={({ pressed }) => [s.button, small && s.small, s[kind], off && s.off, pressed && s.pressed, style]}
    >
      {busy ? (
        <ActivityIndicator color={kind === 'primary' ? color.skyInk : color.sky} />
      ) : (
        <View style={s.label}>
          {icon}
          <T weight="bold" size={small ? 13 : 15} style={{ color: kind === 'primary' ? color.skyInk : kind === 'danger' ? color.red : kind === 'quiet' ? color.sky : color.text2 }}>
            {title}
          </T>
        </View>
      )}
    </Pressable>
  )
}

export function Field({ label, style, ...props }: TextInputProps & { label?: string }) {
  return (
    <View style={{ gap: 6, flexGrow: 1 }}>
      {label ? <T tone="muted" size={12}>{label}</T> : null}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={color.ghost}
        keyboardAppearance="dark"
        {...props}
        style={[s.field, props.multiline && { minHeight: 96, textAlignVertical: 'top' }, style]}
      />
    </View>
  )
}

/** A row of choices where one is picked: years, sort orders, filters. */
export function Chips<V extends string>({ options, value, onChange }:
  { options: { value: V; label: string }[]; value: V; onChange: (value: V) => void }) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8 }}>
      {options.map((o) => (
        <Pressable
          key={o.value}
          accessibilityRole="button"
          accessibilityState={{ selected: o.value === value }}
          onPress={() => onChange(o.value)}
          style={[s.chip, o.value === value && s.chipOn]}
        >
          <T weight="medium" size={13} tone={o.value === value ? 'sky' : 'muted'}>{o.label}</T>
        </Pressable>
      ))}
    </ScrollView>
  )
}

export function Notice({ children, tone = 'muted' }: { children: React.ReactNode; tone?: Tone }) {
  return children ? <T accessibilityLiveRegion="polite" tone={tone} center>{children}</T> : null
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
export function Sheet({ visible, title, onClose, children, footer }:
  { visible: boolean; title: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View style={[s.fill, { backgroundColor: color.bg }]}>
        <Row style={s.sheetHead}>
          <T weight="heading" tone="text" size={18} style={{ flex: 1 }}>{title}</T>
          <Button small kind="quiet" title="Close" onPress={onClose} />
        </Row>
        <Screen footer={footer}>{children}</Screen>
      </View>
    </Modal>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1 },
  content: { padding: 16, gap: 12 },
  footer: { paddingHorizontal: 16, paddingTop: 8, gap: 8, borderTopWidth: 1, borderColor: color.border, backgroundColor: color.bg },
  card: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: 14, padding: 14, gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { minHeight: 46, borderRadius: 10, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { minHeight: 34, paddingHorizontal: 12, borderRadius: 8 },
  primary: { backgroundColor: color.sky },
  outline: { borderColor: color.borderStrong, backgroundColor: color.surface2 },
  danger: { borderColor: color.red },
  quiet: {},
  off: { opacity: 0.45 },
  pressed: { opacity: 0.75 },
  field: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 12, color: color.text, fontSize: 16, fontFamily: font.body },
  chip: { borderRadius: 999, borderWidth: 1, borderColor: color.border, paddingHorizontal: 14, paddingVertical: 8 },
  chipOn: { borderColor: color.sky, backgroundColor: color.surface3 },
  pending: { padding: 32, gap: 12, alignItems: 'stretch' },
  sheetHead: { paddingHorizontal: 16, paddingTop: 16 },
})
