// The website's stat card and the small marks used inside cards.
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native'
import { alpha, cardShadow, color, H, Label, radius, T, type Tone } from '~/ui'

/** A card with a darker title band. Pass `header` to draw the band's contents yourself. */
export function Widget({ title, right, header, children, bodyStyle }: {
  title?: string; right?: React.ReactNode; header?: React.ReactNode; children: React.ReactNode; bodyStyle?: StyleProp<ViewStyle>
}) {
  return (
    <View style={s.widget}>
      <View style={s.head}>
        {header ?? (
          <>
            <H style={{ flexShrink: 1 }}>{title}</H>
            {right}
          </>
        )}
      </View>
      <View style={[s.body, bodyStyle]}>{children}</View>
    </View>
  )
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

export const AllTime = () => <Label size={10}>All time</Label>

/** Shares of a whole as one bar. Empty shares are left out. */
export function SplitBar({ parts, height = 12, gap = 2 }: { parts: { value: number; tint: string }[]; height?: number; gap?: number }) {
  return (
    <View style={{ flexDirection: 'row', gap, height, borderRadius: height / 2, overflow: 'hidden' }}>
      {parts.filter((p) => p.value > 0).map((p, i) => <View key={i} style={{ flex: p.value, backgroundColor: p.tint }} />)}
    </View>
  )
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: 1, backgroundColor: color.borderSoft }, style]} />
}

export function EmptyState({ message }: { message: string }) {
  return <T tone="faint" center style={{ padding: 20 }}>{message}</T>
}

const s = StyleSheet.create({
  widget: { backgroundColor: color.surface, borderColor: color.border, borderWidth: 1, borderRadius: radius.card, overflow: 'hidden', boxShadow: cardShadow },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8, minHeight: 43, paddingHorizontal: 16, paddingVertical: 8, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  body: { paddingHorizontal: 16, paddingVertical: 14 },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 7, borderWidth: 1, borderRadius: radius.badge, minHeight: 26, paddingHorizontal: 9, paddingVertical: 3 },
  badgeSmall: { minHeight: 0, paddingHorizontal: 6 },
  dot: { width: 6, height: 6, borderRadius: 3 },
})
