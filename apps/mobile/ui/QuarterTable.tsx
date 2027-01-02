// The ranked table on Overview and Seasons (components/QuarterTable.tsx).
import type { QuarterlyEntry, QuarterStanding } from '@/lib/sidebar-stats'
import { formatGoalDiff, formatPointsPerGame } from '@/lib/standings'
import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { alpha, color, Label, Row, T } from '~/ui'

/** Fixed so the headings sit over their numbers. Text here grows less than elsewhere to stay inside them. */
const COLUMNS: [string, number, (e: QuarterlyEntry) => string | number][] = [
  ['P', 20, (e) => e.played], ['W', 19, (e) => e.won], ['D', 19, (e) => e.drew], ['L', 19, (e) => e.lost],
  ['GD', 29, (e) => formatGoalDiff(e.goalDiff)], ['PPG', 34, formatPointsPerGame],
]
const POINTS = 29
const MAX_SCALE = 1.1

/** `band` gives the headings the darker strip of a card's title, for a table that opens its card. */
export function TableHead({ title = 'Player', band }: { title?: string; band?: boolean }) {
  return (
    <Row gap={2} style={[s.head, band && { backgroundColor: color.surface2 }]}>
      <Label size={band ? 10.5 : 9.5} track={0.14} tone={band ? 'muted' : 'faint'} numberOfLines={1} maxFontSizeMultiplier={MAX_SCALE} accessibilityRole={band ? 'header' : undefined} style={{ flex: 1 }}>{title}</Label>
      {COLUMNS.map(([name, width]) => <Label key={name} size={9.5} track={0.06} tone="faint" maxFontSizeMultiplier={1} style={{ width, textAlign: 'center' }}>{name}</Label>)}
      <Label size={9.5} track={0.06} maxFontSizeMultiplier={1} style={{ width: POINTS, textAlign: 'right' }}>Pts</Label>
    </Row>
  )
}

export interface TableRow { entry: QuarterlyEntry; rank: number }

/** The top of the table, plus the viewer's own row when they are ranked below it. */
export function tableRows(entries: QuarterlyEntry[], standing: QuarterStanding | null): TableRow[] {
  const rows = entries.map((entry, i) => ({ entry, rank: i + 1 }))
  if (standing && standing.rank > entries.length) rows.push({ entry: standing.entry, rank: standing.rank })
  return rows
}

/** `highlight` lights up a row: the champion's once there is one, until then the viewer's. */
export function TableRows({ rows, me, highlight = me }: { rows: TableRow[]; me: string | null; highlight?: string | null }) {
  return (
    <View style={{ paddingHorizontal: 8, paddingVertical: 8 }}>
      {rows.map(({ entry: e, rank }, i) => {
        const on = e.name === highlight
        return (
          <Fragment key={e.name}>
            {i > 0 && rank !== rows[i - 1].rank + 1 && <View style={s.gap} />}
            <View
              accessible
              accessibilityLabel={`${rank}. ${e.name}${e.name === me ? ', you' : ''}: ${e.points} points, played ${e.played}, won ${e.won}, drew ${e.drew}, lost ${e.lost}, goal difference ${formatGoalDiff(e.goalDiff)}, ${formatPointsPerGame(e)} points per game`}
              style={[s.row, on && { backgroundColor: alpha(color.sky, 10) }]}
            >
              <T weight="mono" size={11} maxFontSizeMultiplier={MAX_SCALE} tone={on ? 'sky' : 'ghost'} style={{ width: 18 }}>{rank}</T>
              <Row gap={6} style={{ flex: 1 }}>
                <T weight={on ? 'bold' : 'bodyMedium'} size={14.5} tone={on ? 'text' : 'text3'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexShrink: 1 }}>{e.name}</T>
                {e.name === me && <You tint={color.sky} />}
              </Row>
              {COLUMNS.map(([name, width, value]) => (
                <T key={name} weight="monoRegular" size={11.5} tone="faint" maxFontSizeMultiplier={1} numberOfLines={1} style={{ width, textAlign: 'center', letterSpacing: -0.3 }}>{value(e)}</T>
              ))}
              <T weight="mono" size={14} tone={on ? 'sky' : 'text2'} maxFontSizeMultiplier={MAX_SCALE} style={{ width: POINTS, textAlign: 'right' }}>{e.points}</T>
            </View>
          </Fragment>
        )
      })}
    </View>
  )
}

/** The solid tag beside the viewer's own name. */
export function You({ tint, children = 'You' }: { tint: string; children?: string }) {
  return (
    <View style={{ backgroundColor: tint, borderRadius: 3, paddingHorizontal: 5, paddingVertical: 2 }}>
      <Label size={9} track={0.1} tone="skyInk" maxFontSizeMultiplier={1.1}>{children}</Label>
    </View>
  )
}

export function QuarterProgress({ gamesLeft, gamesTotal }: { gamesLeft: number; gamesTotal: number }) {
  return (
    <Row style={s.progress}>
      <Label size={10} tone="faint">{`${gamesTotal - gamesLeft} of ${gamesTotal} played`}</Label>
      <Label size={10}>{gamesLeft > 0 ? `${gamesLeft} ${gamesLeft === 1 ? 'game' : 'games'} left` : 'Final'}</Label>
    </Row>
  )
}

const s = StyleSheet.create({
  head: { minHeight: 34, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: color.borderSoft },
  row: { flexDirection: 'row', alignItems: 'center', gap: 2, minHeight: 36, paddingHorizontal: 8, borderRadius: 6 },
  gap: { height: 7, borderTopWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong },
  progress: { justifyContent: 'space-between', marginHorizontal: 16, paddingTop: 10, paddingBottom: 14, borderTopWidth: 1, borderColor: color.borderSoft },
})
