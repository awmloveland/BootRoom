import { View } from 'react-native'
import { color, Row, T, type Tone } from '~/ui'

/** A coloured dot and a few words: connected, linked, waiting. */
export function Status({ tone, children }: { tone: Tone; children: string }) {
  return (
    <Row gap={8}>
      <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: color[tone] }} />
      <T tone="text3" style={{ flexShrink: 1 }}>{children}</T>
    </Row>
  )
}
