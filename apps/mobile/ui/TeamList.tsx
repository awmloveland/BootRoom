import { View } from 'react-native'
import { color, Label, Row, T } from '~/ui'

/** Both sides of a match next to each other. */
export function Teams({ teamA, teamB, me, winner }: { teamA: string[]; teamB: string[]; me?: string | null; winner?: string | null }) {
  const side = (names: string[], label: string, tone: 'sky' | 'violet', won: boolean) => (
    <View style={{ flex: 1, gap: 4 }}>
      <Label tone={tone}>{won ? `${label} · won` : label}</Label>
      {names.map((n) => (
        <T key={n} weight={n === me ? 'bold' : 'body'} style={n === me ? { color: color.lime } : undefined}>{n === me ? `${n} (you)` : n}</T>
      ))}
    </View>
  )
  return (
    <Row style={{ alignItems: 'flex-start' }} gap={12}>
      {side(teamA, 'Team A', 'sky', winner === 'teamA')}
      {side(teamB, 'Team B', 'violet', winner === 'teamB')}
    </Row>
  )
}
