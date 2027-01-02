// The base pieces every screen is built from. Pages are in ui/Page.tsx, panels that slide up in ui/Sheet.tsx.
import { getInitials } from '@/lib/utils'
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet,
  Text, TextInput, View, type StyleProp, type TextInputProps, type TextProps, type TextStyle, type ViewProps, type ViewStyle,
} from 'react-native'
import { Fragment, useState } from 'react'
import { Icon, type IconName } from './Icon'
import { alpha, color, font, radius } from './theme'

export { alpha, cardShadow, color, font, radius } from './theme'
export { Icon, type IconName } from './Icon'

export type Tone = Exclude<keyof typeof color, 'teamA' | 'teamB' | 'glass' | 'glassLine'>

export function T({ tone = 'text2', size = 14, weight = 'body', center, style, ...props }:
  TextProps & { tone?: Tone; size?: number; weight?: keyof typeof font; center?: boolean }) {
  return <Text {...props} style={[{ color: color[tone], fontSize: size, fontFamily: font[weight], textAlign: center ? 'center' : undefined }, style]} />
}

/** Space Grotesk, as on card titles and names in lists. */
export function H({ children, size = 16, tone = 'text', style, header = true, ...props }:
  TextProps & { children: React.ReactNode; size?: number; tone?: Tone; header?: boolean }) {
  return (
    <T accessibilityRole={header ? 'header' : undefined} {...props} weight="heading" tone={tone} size={size} style={[{ letterSpacing: size * (size > 22 ? -0.035 : -0.02) }, style]}>
      {children}
    </T>
  )
}

/** Small mono capitals: headings above cards, badges, meta lines. `track` is letter spacing in em. */
export function Label({ children, tone = 'muted', size = 10.5, track = 0.1, weight = 'mono', style, ...props }:
  TextProps & { children: React.ReactNode; tone?: Tone; size?: number; track?: number; weight?: 'mono' | 'monoRegular'; style?: StyleProp<TextStyle> }) {
  // These sit in tight rows and tables, so very large text settings are capped.
  return (
    <T maxFontSizeMultiplier={1.4} {...props} weight={weight} tone={tone} size={size} style={[{ letterSpacing: size * track, textTransform: 'uppercase' }, style]}>
      {children}
    </T>
  )
}

/** A number in the mono face, tightly set. iOS cuts the last digit by the letter spacing, which the padding gives back. */
export function Num({ children, size = 16, tone = 'text', style, ...props }: TextProps & { children: React.ReactNode; size?: number; tone?: Tone }) {
  return <T maxFontSizeMultiplier={1.2} {...props} weight="mono" size={size} tone={tone} style={[{ letterSpacing: size * -0.05, paddingRight: size * 0.05, fontVariant: ['tabular-nums'] }, style]}>{children}</T>
}

export function Row({ children, style, gap = 8, ...props }: ViewProps & { gap?: number }) {
  return <View {...props} style={[s.row, { gap }, style]}>{children}</View>
}

/** A line across the page with a few words in the middle. */
export function Rule({ children, style }: { children: string; style?: StyleProp<ViewStyle> }) {
  return <Row gap={12} style={style}><View style={s.rule} /><T tone="muted">{children}</T><View style={s.rule} /></Row>
}

export function Card({ children, style, onPress, label }:
  { children: React.ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; label?: string }) {
  if (!onPress) return <View style={[s.card, s.cardBody, style]}>{children}</View>
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.card, s.cardBody, pressed && s.pressedCard, style]}>
      {children}
    </Pressable>
  )
}

/** The website's card: a small title on a darker band. Its children run edge to edge. */
export function Panel({ title, right, children, style }: { title?: string; right?: React.ReactNode; children: React.ReactNode; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={[s.card, style]}>
      {title ? (
        <View style={s.band}>
          <Label accessibilityRole="header" track={0.14} style={{ flexShrink: 1 }}>{title}</Label>
          {typeof right === 'string' ? <Label size={10} tone="faint">{right}</Label> : right}
        </View>
      ) : null}
      {children}
    </View>
  )
}

/** One line of a list inside a Panel, or with `card` a card of its own. The first one under a title band has no rule above it. */
export function ListRow({ title, sub, subTone = 'muted', left, right, onPress, label, line = true, card, chevron = !!onPress, minHeight = card ? 64 : 58, style }: {
  title: React.ReactNode; sub?: React.ReactNode; subTone?: Tone; left?: React.ReactNode; right?: React.ReactNode; onPress?: () => void
  /** Read out in place of the row's text. */
  label?: string; line?: boolean; card?: boolean; chevron?: boolean; minHeight?: number; style?: StyleProp<ViewStyle>
}) {
  const body = (
    <>
      {left}
      <View style={{ flex: 1, gap: 2 }}>
        {typeof title === 'string' ? <H header={false} numberOfLines={1}>{title}</H> : title}
        {typeof sub === 'string' ? <T size={14} tone={subTone} numberOfLines={2}>{sub}</T> : sub}
      </View>
      {right}
      {chevron && <Chevron />}
    </>
  )
  const look = [s.listRow, { minHeight }, card ? s.rowCard : line && s.line, style]
  if (!onPress) return <View style={look}>{body}</View>
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [look, pressed && { backgroundColor: color.surface2 }]}>{body}</Pressable>
}

export const Chevron = () => <Icon name="chevron-right" size={18} tint={color.ghost} stroke={2.2} />

/** Someone's initials in a circle. */
export function Avatar({ name, size = 42, lime }: { name: string; size?: number; lime?: boolean }) {
  return (
    <View accessible={false} style={[s.avatar, { width: size, height: size, borderRadius: size / 2 }, lime && { borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12) }]}>
      <T weight="mono" size={size >= 42 ? 13 : 11} tone={lime ? 'lime' : 'skyLight'} maxFontSizeMultiplier={1}>{getInitials(name)}</T>
    </View>
  )
}

type Kind = 'primary' | 'outline' | 'violet' | 'link' | 'danger'
const BUTTON_TEXT: Record<Kind, Tone> = { primary: 'skyInk', outline: 'text', violet: 'skyInk', link: 'sky', danger: 'redText' }
const PRESSED: Record<Kind, ViewStyle> = {
  primary: { backgroundColor: color.skyPressed }, violet: { backgroundColor: color.violetPressed }, outline: { backgroundColor: color.surface3 },
  danger: { backgroundColor: alpha(color.red, 20) }, link: { opacity: 0.6 },
}

/**
 * The one set of buttons. 52 high for what a page is for, 44 when `small`, inside cards and rows.
 * `outline` is the second choice, `danger` is hard to undo, `link` is words alone, and `violet` only ever joins a league with an invite.
 */
export function Button({ title, onPress, kind = 'primary', disabled, busy, busyTitle, small, icon, label, style }: {
  title: string; onPress: () => void; kind?: Kind
  disabled?: boolean; busy?: boolean; small?: boolean; icon?: IconName
  /** What it says while `busy`, such as 'Sending your code'. */
  busyTitle?: string
  /** Read out in place of the title. */
  label?: string; style?: StyleProp<ViewStyle>
}) {
  const solid = kind === 'primary' || kind === 'violet'
  const off = disabled && !busy
  const tone: Tone = off && solid ? 'skyOffInk' : BUTTON_TEXT[kind]
  // A small button keeps its words under the spinner, so it never changes width.
  const covered = busy && small
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={(busy && busyTitle) || label || title}
      accessibilityState={{ disabled: disabled || busy, busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [s.button, small && s.small, s[kind], off && (solid ? s.offSolid : s.off), pressed && [PRESSED[kind], s.pressed], style]}
    >
      <View style={[s.label, covered && { opacity: 0 }]}>
        {busy && !small ? <ActivityIndicator size="small" color={color[tone]} /> : icon && <Icon name={icon} size={small ? 18 : 20} tint={color[tone]} stroke={2.2} />}
        <T weight={kind === 'link' ? 'medium' : 'heading'} size={small ? 14.5 : 17} tone={tone} center maxFontSizeMultiplier={1.3} style={{ letterSpacing: kind === 'link' ? 0 : -0.15, flexShrink: 1 }}>{(busy && !small && busyTitle) || title}</T>
      </View>
      {covered && <ActivityIndicator color={color[tone]} style={StyleSheet.absoluteFill} />}
    </Pressable>
  )
}

/** The share button everywhere: the box with an arrow out of its top. */
export function ShareButton({ title = 'Share', kind = 'outline', small = true, ...props }: Omit<React.ComponentProps<typeof Button>, 'icon' | 'title'> & { title?: string }) {
  return <Button {...props} title={title} kind={kind} small={small} icon="share" />
}

export function Field({ label, style, onFocus, onBlur, grow = true, ...props }: TextInputProps & { label?: string; grow?: boolean }) {
  const [focused, setFocused] = useState(false)
  return (
    <View style={{ gap: 7, flexGrow: grow ? 1 : 0, flexShrink: 1 }}>
      {label ? <Label style={{ marginLeft: 2 }}>{label}</Label> : null}
      <TextInput
        accessibilityLabel={label ?? props.placeholder}
        placeholderTextColor={color.faint}
        keyboardAppearance="dark"
        selectionColor={color.sky}
        {...props}
        onFocus={(e) => { setFocused(true); onFocus?.(e) }}
        onBlur={(e) => { setFocused(false); onBlur?.(e) }}
        style={[s.field, props.multiline && s.multiline, focused && { borderColor: color.sky }, style]}
      />
    </View>
  )
}

interface Options<V extends string> { options: { value: V; label: string; disabled?: boolean; icon?: IconName; spoken?: string }[]; value: V | ''; onChange: (value: V) => void }

/** Round pills where one is picked: years, sort orders, groups. They scroll out to the edges of the page. */
export function Chips<V extends string>({ options, value, onChange }: Options<V>) {
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0, marginHorizontal: -16 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={o.spoken} accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} hitSlop={{ top: 5, bottom: 5 }} style={[s.chip, on && s.chipOn]}>
            <Label size={11.5} track={0.08} tone={on ? 'skyLight' : 'muted'}>{o.label}</Label>
            {o.icon && <Icon name={o.icon} size={13} tint={color.skyLight} stroke={2.4} />}
          </Pressable>
        )
      })}
    </ScrollView>
  )
}

/** Equal boxes where one is picked, for forms: strength, role, who won. */
export function Choice<V extends string>({ label, options, value, onChange, columns = options.length, height = 46 }:
  Options<V> & { label?: string; columns?: number; height?: number }) {
  return (
    <View style={{ gap: 7 }}>
      {label ? <Label style={{ marginLeft: 2 }}>{label}</Label> : null}
      <View style={s.choices}>
        {options.map((o) => {
          const on = o.value === value
          return (
            <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={o.spoken} accessibilityState={{ selected: on, disabled: o.disabled }} disabled={o.disabled} onPress={() => onChange(o.value)}
              style={[s.choice, { minHeight: height, width: `${100 / columns}%` }, o.disabled && s.off]}>
              <View style={[s.choiceBox, on && s.choiceOn]}>
                <T weight="heading" size={height > 50 ? 16 : 14} tone={on ? 'skyLight' : 'text3'} center numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} maxFontSizeMultiplier={1.2}>{o.label}</T>
              </View>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

/** Headings with a line under the open one: Seasons and Records, the settings pages. */
export function Tabs<V extends string>({ options, value, onChange }: Options<V>) {
  return (
    <View accessibilityRole="tablist" style={s.tabs}>
      {options.map((o) => {
        const on = o.value === value
        return (
          <Pressable key={o.value} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.value)} hitSlop={{ left: 10, right: 10 }} style={s.tab}>
            <H header={false} size={17} tone={on ? 'text' : 'muted'} maxFontSizeMultiplier={1.2}>{o.label}</H>
            {on && <View style={s.tabLine} />}
          </Pressable>
        )
      })}
    </View>
  )
}

export function Notice({ children, tone = 'muted' }: { children: React.ReactNode; tone?: Tone }) {
  return children ? <T accessibilityLiveRegion="polite" tone={tone} size={14} center>{children}</T> : null
}

/** A line of help in a soft band with an (i), so it never floats loose under a control. With `onClose` it has a cross. */
export function Tip({ children, onClose }: { children: string; onClose?: () => void }) {
  return (
    <Row gap={10} style={[s.tip, onClose && { paddingVertical: 8, paddingRight: 2 }]}>
      <Icon name="info" size={17} tint={color.skyLight} stroke={2} />
      <T size={14} tone="text3" style={{ flex: 1 }}>{children}</T>
      {onClose && <Pressable accessibilityRole="button" accessibilityLabel="Close this tip" onPress={onClose} style={s.tipClose}><Icon name="x" size={17} tint={color.muted} stroke={2.4} /></Pressable>}
    </Row>
  )
}

/** What a screen shows before its first data: a spinner, or why there is none. */
export function Pending({ error, onRetry }: { error: string | null; onRetry: () => void }) {
  return (
    <View style={s.pending}>
      {error ? (
        <>
          <Notice tone="redLight">{error}</Notice>
          <Button kind="outline" title="Try again" onPress={onRetry} />
        </>
      ) : (
        <ActivityIndicator color={color.sky} accessibilityLabel="Loading" />
      )}
    </View>
  )
}

/** 'Rav Singh' as 'Rav', and Rav's guest 'Rav Singh +1' as 'Rav +1'. */
export const shortName = (name: string) => [name.split(' ')[0], /\s\+\d+$/.exec(name)?.[0].trim()].filter(Boolean).join(' ')

/** Names separated by commas, with the viewer's own picked out. */
export function NameList({ names, me }: { names: string[]; me: string | null }) {
  return (
    <T size={15} tone="text3" style={{ flex: 1, lineHeight: 21 }}>
      {names.map((name, i) => (
        <Fragment key={name}>
          {i > 0 && ', '}
          {name === me ? <T weight="bold" size={15} tone="text">You</T> : shortName(name)}
        </Fragment>
      ))}
    </T>
  )
}

const s = StyleSheet.create({
  rule: { flex: 1, height: 1, backgroundColor: color.borderStrong },
  row: { flexDirection: 'row', alignItems: 'center' },
  card: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: radius.card, overflow: 'hidden' },
  cardBody: { paddingHorizontal: 16, paddingVertical: 14, gap: 10 },
  pressedCard: { borderColor: color.borderActive },
  band: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, minHeight: 38, paddingHorizontal: 16, paddingVertical: 6, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.borderSoft },
  listRow: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 8 },
  line: { borderTopWidth: 1, borderColor: color.borderSoft },
  rowCard: { paddingHorizontal: 14, borderWidth: 1, borderColor: color.border, borderRadius: radius.tile, backgroundColor: color.surface },
  avatar: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, backgroundColor: alpha(color.sky, 10) },
  button: { minHeight: 52, borderRadius: radius.tile, paddingHorizontal: 16, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'transparent' },
  label: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  small: { minHeight: 44, borderRadius: radius.control, paddingHorizontal: 14 },
  primary: { backgroundColor: color.sky },
  outline: { borderColor: color.borderStrong, backgroundColor: color.surface },
  violet: { backgroundColor: color.violet },
  link: {},
  danger: { borderColor: alpha(color.red, 45), backgroundColor: alpha(color.red, 10) },
  off: { opacity: 0.5 },
  offSolid: { backgroundColor: color.skyOff },
  pressed: { transform: [{ scale: 0.98 }] },
  field: { minHeight: 48, backgroundColor: color.surface2, borderColor: color.borderStrong, borderWidth: 1, borderRadius: radius.control, paddingHorizontal: 14, paddingVertical: 10, color: color.text, fontSize: 16, fontFamily: font.body },
  multiline: { minHeight: 96, paddingTop: 13, textAlignVertical: 'top' },
  chip: { height: 34, flexDirection: 'row', alignItems: 'center', gap: 6, borderRadius: 17, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, paddingHorizontal: 14 },
  chipOn: { borderColor: alpha(color.sky, 50), backgroundColor: '#0c2133' },
  tip: { paddingHorizontal: 12, paddingVertical: 11, borderWidth: 1, borderColor: alpha(color.sky, 20), borderRadius: radius.control, backgroundColor: alpha(color.sky, 7) },
  tipClose: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  choices: { flexDirection: 'row', flexWrap: 'wrap', margin: -4 },
  choice: { padding: 4, minWidth: 0 },
  choiceBox: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 6, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2 },
  choiceOn: { borderColor: color.sky, backgroundColor: '#102d40' },
  tabs: { flexDirection: 'row', gap: 26, paddingHorizontal: 18, borderBottomWidth: 1, borderColor: color.border },
  tab: { minHeight: 46, justifyContent: 'center' },
  tabLine: { position: 'absolute', left: 0, right: 0, bottom: -1, height: 3, borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: color.sky },
  pending: { padding: 32, gap: 12, alignItems: 'stretch' },
})
