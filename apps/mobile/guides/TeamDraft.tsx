import { StyleSheet, View } from 'react-native'
import { color, radius, Row, T } from '~/ui'

/** Which side takes each ranked player, strongest first. */
const SNAKE = 'ABBAABBA'
const DRAFTS = [
  { title: 'Taking turns', order: 'ABABABAB', verdict: 'Team A is stronger', tone: 'warning' },
  { title: 'Picking in a snake', order: SNAKE, verdict: 'Level', tone: 'lime' },
] as const

const total = (order: string, side: string) => order.split('').reduce((sum, s, i) => (s === side ? sum + i + 1 : sum), 0)

function Picks({ order }: { order: string }) {
  return (
    <Row gap={4}>
      {order.split('').map((side, i) => (
        <View key={i} style={[s.pick, side === 'A' ? s.a : s.b]}>
          <T weight="heading" size={18} tone={side === 'A' ? 'text2' : 'violetText'} maxFontSizeMultiplier={1.3}>{String(i + 1)}</T>
          <T weight="mono" size={12} tone={side === 'A' ? 'text2' : 'violetText'} maxFontSizeMultiplier={1.3}>{side}</T>
        </View>
      ))}
    </Row>
  )
}

/** The snake order alone, for the guide's card. */
export const SnakePicture = () => <Picks order={SNAKE} />

/** Eight ranked players split by taking turns, then in a snake. */
export function TeamDraft() {
  return (
    <View style={s.card}>
      <View style={{ gap: 30, paddingHorizontal: 16, paddingVertical: 20 }}>
        {DRAFTS.map(({ title, order, verdict, tone }) => (
          <View key={title} style={{ gap: 12 }}>
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T weight="heading" size={17} tone="text">{title}</T>
              <T weight="heading" size={17} tone={tone}>{verdict}</T>
            </Row>
            <Picks order={order} />
            <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
              <T weight="mono" size={13} tone="skyLight">{`Team A adds up to ${total(order, 'A')}`}</T>
              <T weight="mono" size={13} tone="violetLight">{`Team B ${total(order, 'B')}`}</T>
            </Row>
          </View>
        ))}
      </View>
      <T tone="muted" style={s.caption}>Numbers are player rankings, 1 being the strongest, so a lower total means a stronger side.</T>
    </View>
  )
}

const s = StyleSheet.create({
  card: { marginVertical: 8, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  caption: { borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2, paddingHorizontal: 16, paddingVertical: 14, lineHeight: 22 },
  pick: { flex: 1, alignItems: 'center', gap: 3, borderWidth: 1, borderRadius: radius.control, paddingVertical: 9 },
  a: { borderColor: color.sky, backgroundColor: 'rgba(8,47,73,.75)' },
  b: { borderColor: color.violet, backgroundColor: 'rgba(46,16,101,.65)' },
})
