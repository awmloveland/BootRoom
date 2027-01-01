// One player's numbers, over the list they were opened from.
import { parseWeekDate } from '@/lib/dates'
import { computeTeammates } from '@/lib/sidebar-stats'
import { computeYearStats } from '@/lib/standings'
import type { Player, Week } from '@/lib/types'
import { getSeasons } from '@/lib/utils'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Avatar, Button, Chips, color, Icon, Label, Num, radius, Row, T, type Tone } from '~/ui'
import { FormCircles } from '~/ui/FormDots'
import { Sheet } from '~/ui/Sheet'
import { TeammatesChart } from '~/ui/TeammatesChart'
import { Divider, SplitBar } from '~/ui/Widget'

/** The player's last eight results, newest first. */
function lastEight(name: string, weeks: Week[]): string {
  return weeks
    .filter((w) => w.status === 'played' && w.winner && [...w.teamA, ...w.teamB].includes(name))
    .sort((a, b) => parseWeekDate(b.date).getTime() - parseWeekDate(a.date).getTime())
    .slice(0, 8)
    .map((w) => (w.winner === 'draw' ? 'D' : w[w.winner!].includes(name) ? 'W' : 'L'))
    .join('')
}

export function PlayerSheet({ player, weeks, onEdit, onClose }: { player: Player; weeks: Week[]; onEdit?: () => void; onClose: () => void }) {
  const [year, setYear] = useState('all')
  const years = getSeasons(weeks.filter((w) => w.status === 'played' && [...w.teamA, ...w.teamB].includes(player.name)))
  const stats = year === 'all' ? player : { ...player, ...computeYearStats(player.name, weeks, year) }
  const teammates = computeTeammates(player.name, weeks)
  const tiles: { value: string; label: string; tone: Tone }[] = [
    { value: `${Math.round(stats.winRate)}%`, label: 'Win rate', tone: 'sky' },
    { value: (stats.played ? (stats.won * 3 + stats.drew) / stats.played : 0).toFixed(1), label: 'Pts a game', tone: 'text' },
    { value: String(stats.played), label: year === 'all' ? 'Games ever' : `Games in ${year}`, tone: 'text' },
  ]

  return (
    <Sheet
      title={player.name}
      left={<Avatar name={player.name} size={58} />}
      meta={<Label size={12}>{`${player.mentality === 'goalkeeper' ? 'GK · ' : ''}${stats.won}W · ${stats.drew}D · ${stats.lost}L`}</Label>}
      onClose={onClose}
    >
      {years.length > 1 && <Chips options={[{ value: 'all', label: 'All time' }, ...years.map((y) => ({ value: y, label: y }))]} value={year} onChange={setYear} />}
      <Row style={{ alignItems: 'stretch' }}>
        {tiles.map((t) => (
          <View key={t.label} accessible style={s.tile}>
            <Num size={25} tone={t.tone}>{t.value}</Num>
            <Label size={9.5} numberOfLines={1}>{t.label}</Label>
          </View>
        ))}
      </Row>
      <Row style={s.line}>
        <Label>Last eight</Label>
        <FormCircles form={lastEight(player.name, weeks)} />
      </Row>
      {stats.played > 0 && (
        <View style={{ gap: 8, paddingHorizontal: 4 }}>
          <SplitBar height={8} parts={[{ value: stats.timesTeamA, tint: color.sky }, { value: stats.timesTeamB, tint: color.violet }]} />
          <Row style={{ justifyContent: 'space-between' }}>
            <Label tone="skyLight">{`${stats.timesTeamA} for Team A`}</Label>
            <Label tone="violetLight">{`${stats.timesTeamB} for Team B`}</Label>
          </Row>
        </View>
      )}
      <Divider style={{ marginHorizontal: 4 }} />
      <View style={{ gap: 6, paddingHorizontal: 4 }}>
        <Row style={{ justifyContent: 'space-between', marginBottom: 4 }}>
          <Label>Win % with teammates</Label>
          <Label tone="ghost">Min 5 games</Label>
        </Row>
        {teammates.length > 0 ? <TeammatesChart teammates={teammates} /> : <T tone="muted">{`Nobody has played 5 games with ${player.name.split(' ')[0]} yet.`}</T>}
      </View>
      {onEdit && <Button kind="outline" title="Edit player" icon={<Icon name="pencil" size={17} tint={color.text3} />} onPress={onEdit} />}
    </Sheet>
  )
}

const s = StyleSheet.create({
  tile: { flex: 1, gap: 7, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 13, paddingVertical: 14 },
  line: { justifyContent: 'space-between', paddingHorizontal: 4, flexWrap: 'wrap' },
})
