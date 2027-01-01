// The ranked table on Overview and Seasons (components/QuarterTable.tsx).
import type { QuarterlyEntry, QuarterStanding } from '@/lib/sidebar-stats'
import { formatGoalDiff } from '@/lib/standings'
import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { alpha, color, Label, Row, T } from '~/ui'

/** Fixed so the headings sit over their numbers. Text here grows less than elsewhere to stay inside them. */
const COLUMNS = [['P', 30], ['W', 30], ['D', 30], ['L', 30], ['Pts', 42]] as const
const MAX_SCALE = 1.1

export function TableHead() {
  return (
    <Row gap={0} style={s.head}>
      <Label size={10.5} track={0.08} tone="faint" maxFontSizeMultiplier={MAX_SCALE} style={s.rank}>#</Label>
      <Label size={10.5} track={0.08} tone="faint" maxFontSizeMultiplier={MAX_SCALE} style={{ flex: 1 }}>Player</Label>
      {COLUMNS.map(([name, width]) => (
        <Label key={name} size={10.5} track={0.08} tone={name === 'Pts' ? 'muted' : 'faint'} maxFontSizeMultiplier={MAX_SCALE} style={{ width, textAlign: 'center' }}>{name}</Label>
      ))}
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

/** `tag` marks the highlighted row as the viewer's own; leave it off when it is the champion's. */
export function TableRows({ rows, highlight, tag = true }: { rows: TableRow[]; highlight: string | null; tag?: boolean }) {
  return (
    <View>
      {rows.map(({ entry: e, rank }, i) => {
        const on = e.name === highlight
        return (
          <Fragment key={e.name}>
            {i > 0 && rank !== rows[i - 1].rank + 1 && <View style={s.gap} />}
            <View
              accessible
              accessibilityLabel={`${rank}. ${e.name}${on && tag ? ', you' : ''}: ${e.points} points, played ${e.played}, won ${e.won}, drew ${e.drew}, lost ${e.lost}, goal difference ${formatGoalDiff(e.goalDiff)}`}
              style={[s.row, on && { backgroundColor: alpha(color.sky, 10) }]}
            >
              <T weight="mono" size={12} maxFontSizeMultiplier={MAX_SCALE} tone={on ? 'sky' : 'ghost'} style={s.rank}>{rank}</T>
              <Row style={{ flex: 1 }}>
                <T weight={on ? 'bold' : 'bodyMedium'} size={15} tone={on ? 'text' : 'text3'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexShrink: 1 }}>{e.name}</T>
                {on && tag && <You tint={color.sky} />}
              </Row>
              {[e.played, e.won, e.drew, e.lost].map((value, c) => (
                <T key={c} weight="monoRegular" size={13} tone="muted" maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={{ width: COLUMNS[c][1], textAlign: 'center' }}>{value}</T>
              ))}
              <T weight="mono" size={15} tone={on ? 'sky' : 'text'} maxFontSizeMultiplier={MAX_SCALE} style={{ width: 42, textAlign: 'center' }}>{e.points}</T>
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
      <Label>{`${gamesTotal - gamesLeft} of ${gamesTotal} played`}</Label>
      <Label>{gamesLeft > 0 ? `${gamesLeft} ${gamesLeft === 1 ? 'game' : 'games'} left` : 'Final'}</Label>
    </Row>
  )
}

const s = StyleSheet.create({
  head: { height: 33, paddingHorizontal: 6, backgroundColor: color.surface2 },
  rank: { width: 32, textAlign: 'center', marginRight: 2 },
  row: { flexDirection: 'row', alignItems: 'center', minHeight: 42, paddingHorizontal: 6, borderTopWidth: 1, borderColor: color.borderSoft },
  gap: { height: 7, borderTopWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong },
  progress: { justifyContent: 'space-between', paddingHorizontal: 16, paddingVertical: 12, borderTopWidth: 1, borderColor: color.borderSoft },
})
