// A week in the results list, and the card that leads its own page.
import { getMarginBarWidth } from '@/lib/standings'
import type { Week, Winner } from '@/lib/types'
import type { Href } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { color, H, Label, ListRow, Num, Row } from '~/ui'
import { Badge, SplitBar } from '~/ui/Widget'

export const matchKey = (w: Pick<Week, 'season' | 'week'>) => `${w.season}-${w.week}`
export const matchPath = (slug: string, w: Pick<Week, 'season' | 'week'>) => `/${slug}/results/${matchKey(w)}` as Href

function ResultBadge({ week }: { week: Week }) {
  if (week.status === 'cancelled') return <Badge kind="red">Cancelled</Badge>
  if (week.status === 'scheduled') return <Badge kind="warning">Awaiting result</Badge>
  if (week.status === 'dnf') return <Badge>DNF</Badge>
  // Old rows can be marked played without a winner.
  if (week.status === 'unrecorded' || !week.winner) return <Badge kind="dashed">No result</Badge>
  if (week.winner === 'draw') return <Badge>Draw</Badge>
  const margin = Math.abs(week.goal_difference ?? 0)
  return (
    <Badge kind={week.winner === 'teamA' ? 'sky' : 'violet'}>
      {week.winner === 'teamA' ? 'Team A' : 'Team B'}{margin > 0 && <Num size={12} tone="lime">{` +${margin}`}</Num>}
    </Badge>
  )
}

/** One week on a card of its own. Without `onPress` there is nothing more to see, so it does not open. */
export function MatchCard({ week, onPress }: { week: Week; onPress?: () => void }) {
  const quiet = week.status === 'cancelled' || week.status === 'unrecorded'
  return (
    <ListRow card minHeight={62} style={quiet && s.quiet} onPress={onPress} right={<ResultBadge week={week} />}
      title={<H header={false} maxFontSizeMultiplier={1.3}>{`Week ${week.week}`}</H>}
      sub={<Label size={10} numberOfLines={1} style={{ marginTop: 2 }}>{matchMeta(week)}</Label>} />
  )
}

/** '4 Jun 2026 · 5-a-side' */
export const matchMeta = (w: Week) => [w.date.replace(/^0/, ''), w.status !== 'cancelled' && w.format].filter(Boolean).join(' · ')

/** How big the win was, as the share of a bar. */
export function MarginBar({ winner, goalDifference, caption }: { winner: NonNullable<Winner>; goalDifference?: number | null; caption: string | null }) {
  const width = getMarginBarWidth(winner, goalDifference)
  return (
    <View style={{ gap: 8 }}>
      <SplitBar parts={[{ value: width, tint: color.sky }, { value: 100 - width, tint: color.violet }]} />
      <Row style={{ justifyContent: 'space-between' }}>
        <Label size={10} tone={winner === 'teamB' ? 'muted' : 'skyLight'}>Team A</Label>
        <Label tone={winner === 'draw' ? 'muted' : 'lime'} style={{ flexShrink: 1, textAlign: 'center' }}>{caption}</Label>
        <Label size={10} tone={winner === 'teamA' ? 'muted' : 'violetLight'}>Team B</Label>
      </Row>
    </View>
  )
}

const s = StyleSheet.create({
  quiet: { opacity: 0.65, backgroundColor: 'transparent' },
})
