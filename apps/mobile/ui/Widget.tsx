// The website's stat card and the small marks used inside cards.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { alpha, color, Label, Panel, radius, T, type Tone } from '~/ui'

/** A Panel whose contents sit inside its edges. */
export function Widget({ title, right, children, bodyStyle }: { title: string; right?: React.ReactNode; children: React.ReactNode; bodyStyle?: StyleProp<ViewStyle> }) {
  return <Panel title={title} right={right}><View style={[s.body, bodyStyle]}>{children}</View></Panel>
}

type BadgeKind = 'sky' | 'violet' | 'lime' | 'red' | 'warning' | 'plain' | 'dashed'

const BADGE: Record<BadgeKind, { border: string; bg?: string; text: Tone }> = {
  sky: { border: alpha(color.sky, 40), bg: alpha(color.sky, 12), text: 'skyLight' },
  violet: { border: alpha(color.violet, 40), bg: alpha(color.violet, 12), text: 'violetLight' },
  lime: { border: alpha(color.lime, 35), bg: alpha(color.lime, 8), text: 'lime' },
  red: { border: alpha(color.red, 40), bg: alpha(color.red, 12), text: 'redLight' },
  warning: { border: alpha(color.warning, 40), bg: alpha(color.warning, 8), text: 'warning' },
  plain: { border: color.borderStrong, text: 'muted' },
  dashed: { border: color.borderStrong, text: 'ghost' },
}

export function Badge({ children, kind = 'plain', dot, size = 10.5, style }:
  { children: React.ReactNode; kind?: BadgeKind; dot?: boolean; size?: number; style?: StyleProp<ViewStyle> }) {
  const b = BADGE[kind]
  return (
    <View style={[s.badge, size < 10 && s.badgeSmall, { borderColor: b.border, backgroundColor: b.bg }, kind === 'dashed' && { borderStyle: 'dashed' }, style]}>
      {dot && <View style={[s.dot, { backgroundColor: color[b.text === 'skyLight' ? 'sky' : b.text] }]} />}
      <Label size={size} track={0.1} tone={b.text} numberOfLines={1}>{children}</Label>
    </View>
  )
}

/** Says a card's numbers are not the quarter's. */
export const AllTime = () => <Badge kind="sky" size={9.5}>All time</Badge>

/** Shares of a whole as one bar. Empty shares are left out. */
export function SplitBar({ parts, height = 9, gap = 2 }: { parts: { value: number; tint: string }[]; height?: number; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap, height, borderRadius: 3, overflow: 'hidden' }}>
      {parts.filter((p) => p.value > 0).map((p, i) => <View key={i} style={{ flex: p.value, backgroundColor: p.tint }} />)}
    </View>
  )
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: color.borderSoft }, style]} />
}

/** A label on a thin rule: the month a run of results belongs to. */
export function RuleLabel({ children }: { children: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 2, paddingVertical: 8 }}>
      <View style={{ flex: 1, height: 1, backgroundColor: color.border }} />
      <Label accessibilityRole="header" size={11} track={0.18}>{children}</Label>
      <View style={{ flex: 1, height: 1, backgroundColor: color.border }} />
    </View>
  )
}

export function EmptyState({ message }: { message: string }) {
  return <T tone="faint" center style={{ padding: 20 }}>{message}</T>
}

const s = StyleSheet.create({
  body: { paddingHorizontal: 16, paddingVertical: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: radius.badge, minHeight: 26, paddingHorizontal: 9, paddingVertical: 3 },
  badgeSmall: { minHeight: 0, paddingHorizontal: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
})
