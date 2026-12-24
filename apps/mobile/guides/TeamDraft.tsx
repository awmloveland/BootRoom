import { View } from 'react-native'
import { Card, color, Row, T } from '~/ui'

const total = (order: string, side: string) => order.split('').reduce((sum, s, i) => (s === side ? sum + i + 1 : sum), 0)

function Picks({ order }: { order: string }) {
  return (
    <Row gap={4}>
      {order.split('').map((side, i) => (
        <View key={i} style={{ flex: 1, alignItems: 'center', borderWidth: 1, borderRadius: 4, paddingVertical: 6, borderColor: side === 'A' ? color.sky : color.violet }}>
          <T weight="bold" size={16}>{String(i + 1)}</T>
          <T weight="mono" size={11}>{side}</T>
        </View>
      ))}
    </Row>
  )
}

export const SnakePicture = () => null

export function TeamDraft() {
  return (
    <Card>
      {[{ title: 'Taking turns', order: 'ABABABAB', verdict: 'Team A is stronger' }, { title: 'Picking in a snake', order: 'ABBAABBA', verdict: 'Level' }].map((d) => (
        <View key={d.title} style={{ gap: 6 }}>
          <Row style={{ justifyContent: 'space-between' }}><T weight="bold" tone="text">{d.title}</T><T tone="amber">{d.verdict}</T></Row>
          <Picks order={d.order} />
          <T size={12} tone="muted">{`Team A adds up to ${total(d.order, 'A')} · Team B ${total(d.order, 'B')}`}</T>
        </View>
      ))}
      <T size={12} tone="faint">Numbers are player rankings, 1 being the strongest, so a lower total means a stronger side.</T>
    </Card>
  )
}
