// The ranked table on Overview and Seasons (components/QuarterTable.tsx).
import type { QuarterlyEntry, QuarterStanding } from '@/lib/sidebar-stats'
import { formatGoalDiff, formatPointsPerGame } from '@/lib/standings'
import { Fragment } from 'react'
import { StyleSheet, View } from 'react-native'
import { alpha, color, Icon, Label, radius, Row, T } from '~/ui'

/** Fixed so the headings sit over their numbers. Text here grows less than elsewhere to stay inside them. */
const COLUMNS = [['P', 22], ['W', 18], ['D', 18], ['L', 18], ['GD', 26], ['PPG', 28], ['Pts', 26]] as const
const MAX_SCALE = 1.1

export function TableHead({ title }: { title: string }) {
  return (
    <Row gap={4} style={{ flex: 1 }}>
      <Label track={0.12} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.8} style={{ flex: 1 }}>{title}</Label>
      {COLUMNS.map(([name, width]) => (
        <Label key={name} size={8.5} track={0.08} tone={name === 'Pts' ? 'faint' : 'ghost'} maxFontSizeMultiplier={MAX_SCALE} style={{ width, textAlign: name === 'Pts' ? 'right' : 'center' }}>
          {name}
        </Label>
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
    <View style={{ gap: 2 }}>
      {rows.map(({ entry: e, rank }, i) => {
        const on = e.name === highlight
        const cells = [e.played, e.won, e.drew, e.lost, formatGoalDiff(e.goalDiff), formatPointsPerGame(e)]
        return (
          <Fragment key={e.name}>
            {i > 0 && rank !== rows[i - 1].rank + 1 && <View style={s.gap} />}
            <View
              accessible
              accessibilityLabel={`${rank}. ${e.name}${on && tag ? ', you' : ''}: ${e.points} points, played ${e.played}, won ${e.won}, drew ${e.drew}, lost ${e.lost}, goal difference ${formatGoalDiff(e.goalDiff)}`}
              style={[s.row, on && { backgroundColor: alpha(color.sky, 10) }]}
            >
              <T weight="mono" size={10} maxFontSizeMultiplier={MAX_SCALE} tone={on ? 'sky' : 'ghost'} style={{ width: 16 }}>{rank}</T>
              <T weight={on ? 'bold' : 'bodyMedium'} size={12.5} tone={on ? 'text' : 'muted'} numberOfLines={1} style={{ flex: 1 }}>{e.name}</T>
              {on && tag && <You tint={color.sky} />}
              {cells.map((value, c) => (
                <T key={c} weight="monoRegular" size={10.5} tone="ghost" maxFontSizeMultiplier={MAX_SCALE} numberOfLines={1} style={{ width: COLUMNS[c][1], textAlign: 'center' }}>{value}</T>
              ))}
              <T weight="mono" size={12} tone={on ? 'sky' : 'text2'} maxFontSizeMultiplier={MAX_SCALE} style={{ width: 26, textAlign: 'right' }}>{e.points}</T>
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
      <Label size={7.5} track={0.14} tone="skyInk">{children}</Label>
    </View>
  )
}

export function QuarterProgress({ gamesLeft, gamesTotal }: { gamesLeft: number; gamesTotal: number }) {
  return (
    <Row style={s.progress}>
      <Label weight="monoRegular" size={8.5} track={0.14}>{`${gamesTotal - gamesLeft} of ${gamesTotal} played`}</Label>
      <Label size={8.5} track={0.14} tone="muted">{gamesLeft > 0 ? `${gamesLeft} ${gamesLeft === 1 ? 'game' : 'games'} left` : 'Final'}</Label>
    </Row>
  )
}

/** Lime box naming a champion. */
export function ChampionBox({ label, name, points }: { label: string; name: string; points?: number | null }) {
  return (
    <Row style={s.champion} gap={10}>
      <View style={{ flex: 1, gap: 4 }}>
        <Label size={8.5} tone="lime">{label}</Label>
        <Row gap={6}>
          <T weight="heading" tone="text" numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
          {points != null && <Label weight="monoRegular" size={9.5} track={0.12} tone="muted">{`${points} pts`}</Label>}
        </Row>
      </View>
      <Icon name="trophy" size={18} tint={color.lime} stroke={1.8} />
    </Row>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 4, marginHorizontal: -4, paddingVertical: 4, borderRadius: radius.control },
  gap: { marginVertical: 6, borderTopWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong },
  progress: { justifyContent: 'space-between', marginTop: 10, paddingTop: 9, borderTopWidth: 1, borderColor: color.borderSoft },
  champion: { backgroundColor: alpha(color.lime, 7), borderWidth: 1, borderColor: alpha(color.lime, 30), borderRadius: 8, paddingHorizontal: 12, paddingVertical: 9 },
})
