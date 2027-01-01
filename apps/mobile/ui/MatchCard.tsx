// A week in the results list, and the card that leads its own page.
import { getMarginBarWidth } from '@/lib/standings'
import type { Week, Winner } from '@/lib/types'
import type { Href } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { Chevron, color, H, Label, Num, Row } from '~/ui'
import { Badge, SplitBar } from '~/ui/Widget'

export const matchKey = (w: Pick<Week, 'season' | 'week'>) => `${w.season}-${w.week}`
export const matchPath = (slug: string, w: Pick<Week, 'season' | 'week'>) => `/${slug}/results/${matchKey(w)}` as Href

/** How the week went for the viewer, or for everyone when they did not play. */
export function outcomeFor(week: Week, me: string | null): string {
  if (week.status === 'cancelled') return 'No game'
  if (week.status === 'unrecorded') return 'Not recorded'
  if (week.status === 'scheduled') return 'Waiting for the result'
  if (week.status === 'dnf') return 'Didn’t finish'
  const side = me && week.teamA.includes(me) ? 'teamA' : me && week.teamB.includes(me) ? 'teamB' : null
  if (!week.winner) return 'No result'
  if (me) {
    if (!side) return 'You didn’t play'
    return week.winner === 'draw' ? 'You drew' : week.winner === side ? 'You won' : 'You lost'
  }
  return `${week.teamA.length} v ${week.teamB.length}`
}

function ResultBadge({ week }: { week: Week }) {
  if (week.status === 'cancelled') return <Badge kind="red">Cancelled</Badge>
  if (week.status === 'scheduled') return <Badge kind="warning">Awaiting result</Badge>
  if (week.status === 'dnf') return <Badge>DNF</Badge>
  // Old rows can be marked played without a winner.
  if (week.status === 'unrecorded' || !week.winner) return <Badge kind="dashed">No result</Badge>
  if (week.winner === 'draw') return <Badge>Drawn</Badge>
  const margin = Math.abs(week.goal_difference ?? 0)
  return (
    <Badge kind={week.winner === 'teamA' ? 'sky' : 'violet'}>
      {week.winner === 'teamA' ? 'Team A' : 'Team B'}{margin > 0 && <Num size={12} tone="lime">{`  +${margin}`}</Num>}
    </Badge>
  )
}

/** Without `onPress` there is nothing more to see, so the row does not open. */
export function MatchRow({ week, me, onPress }: { week: Week; me: string | null; onPress?: () => void }) {
  const [day, month] = week.date.split(' ')
  const quiet = week.status === 'cancelled' || week.status === 'unrecorded'
  const body = (
    <>
      <View style={{ width: 36, alignItems: 'center', gap: 3 }}>
        <H header={false} size={21} tone={quiet ? 'muted' : 'text'} maxFontSizeMultiplier={1.2} style={{ letterSpacing: -0.7 }}>{parseInt(day, 10)}</H>
        <Label size={10} maxFontSizeMultiplier={1.2}>{month}</Label>
      </View>
      <View style={{ flex: 1, gap: 4 }}>
        <H header={false} tone={quiet ? 'muted' : 'text'}>{`Week ${week.week}`}</H>
        <Label numberOfLines={1}>{outcomeFor(week, me)}</Label>
      </View>
      <ResultBadge week={week} />
      {onPress ? <Chevron /> : <View style={{ width: 18 }} />}
    </>
  )
  if (!onPress) return <View style={s.row}>{body}</View>
  return <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.row, pressed && { backgroundColor: color.surface2 }]}>{body}</Pressable>
}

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
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 8, borderTopWidth: 1, borderColor: color.borderSoft },
})
