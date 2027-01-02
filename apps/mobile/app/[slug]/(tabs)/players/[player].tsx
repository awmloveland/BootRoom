// One player's numbers, all time or for a year.
import { computeTeammates } from '@/lib/sidebar-stats'
import { computeYearStats } from '@/lib/standings'
import type { Player } from '@/lib/types'
import { getSeasons } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useLeague } from '~/providers/LeagueProvider'
import { Avatar, Chips, color, Label, Num, Panel, Row, T } from '~/ui'
import { FormLetters } from '~/ui/FormDots'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { goBack, RoundButton } from '~/ui/Page'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { TeammatesChart } from '~/ui/TeammatesChart'
import { Widget } from '~/ui/Widget'

export default function PlayerPage() {
  // `from` is set when Overview opened this page, so that back returns there and not to the list.
  const { player: id = '', from } = useLocalSearchParams<{ player: string; from?: string }>()
  const { view } = useLeague()
  const [editing, setEditing] = useState(false)
  const player = view?.players.find((p) => p.playerId === id)

  function back() {
    goBack()
    if (from === 'overview' && view) router.navigate(`/${view.league.slug}/overview`)
  }

  return (
    <LeaguePage title={player?.name ?? 'Player'} back={back} bar={false}
      lead={player && <Avatar name={player.name} size={50} />}
      action={player && view?.isAdmin ? <RoundButton icon="pencil" label={`Edit ${player.name}`} onPress={() => setEditing(true)} /> : undefined}>
      {(league) => (player ? (
        <>
          <Body view={league} player={player} />
          {editing && <PlayerEditor leagueId={league.league.id} player={player} onClose={() => { setEditing(false); league.reload() }} />}
        </>
      ) : <T tone="muted">This player isn’t in the league any more.</T>)}
    </LeaguePage>
  )
}

function Body({ view: { weeks }, player }: { view: LeagueView; player: Player }) {
  const [year, setYear] = useState('all')
  const { name } = player
  const mine = weeks.filter((w) => w.status === 'played' && [...w.teamA, ...w.teamB].includes(name))
  const years = getSeasons(mine)
  const shown = year === 'all' ? mine : mine.filter((w) => w.season === year)
  const stats = year === 'all' ? player : computeYearStats(name, weeks, year)
  const sides = year === 'all'
    ? { a: player.timesTeamA, b: player.timesTeamB }
    : { a: shown.filter((w) => w.teamA.includes(name)).length, b: shown.filter((w) => w.teamB.includes(name)).length }
  const teammates = computeTeammates(name, year === 'all' ? weeks : shown)

  return (
    <>
      {years.length > 1 && <Chips options={[{ value: 'all', label: 'All time' }, ...years.map((y) => ({ value: y, label: y }))]} value={year} onChange={setYear} />}
      <Panel>
        <Row style={s.numbers}>
          <View accessible style={s.number}><Label size={10}>Win rate</Label><Num size={27} tone="sky">{stats.winRate.toFixed(1)}<Num size={15} tone="sky">%</Num></Num></View>
          <View accessible style={s.number}><Label size={10}>Played</Label><Num size={27}>{stats.played}</Num></View>
          <View style={{ gap: 7 }}><Label size={10}>Last 5</Label><View style={{ height: 34, justifyContent: 'center' }}><FormLetters form={stats.recentForm} size={15} /></View></View>
        </Row>
      </Panel>
      {stats.played > 0 && (
        <>
          <Shares title="Results" parts={[
            { label: 'Won', value: stats.won, tint: color.sky }, { label: 'Drawn', value: stats.drew, tint: color.draw, text: color.muted }, { label: 'Lost', value: stats.lost, tint: color.red },
          ]} />
          <Shares title="Team split" parts={[{ label: 'Team A', value: sides.a, tint: color.sky }, { label: 'Team B', value: sides.b, tint: color.violet }]} />
        </>
      )}
      <Widget title="Win % with teammates" right={<Label size={10} tone="faint">Min 5 together</Label>} bodyStyle={{ paddingVertical: 8 }}>
        {teammates.length > 0 ? <TeammatesChart teammates={teammates} /> : <T tone="muted" style={{ paddingVertical: 6 }}>{`Nobody has played 5 games with ${name.split(' ')[0]}${year === 'all' ? '' : ` in ${year}`} yet.`}</T>}
      </Widget>
    </>
  )
}

/** A bar with each part's count above it and its name below. The last part sits at the right. */
function Shares({ title, parts }: { title: string; parts: { label: string; value: number; tint: string; text?: string }[] }) {
  const some = parts.filter((p) => p.value > 0)
  const cell = (i: number, value: number) => ({ flexGrow: value, flexBasis: 0, minWidth: 48, alignItems: i > 0 && i === some.length - 1 && parts.length === 2 ? 'flex-end' as const : 'flex-start' as const })
  return (
    <Widget title={title}>
      <View accessible accessibilityLabel={parts.map((p) => `${p.label} ${p.value}`).join(', ')} style={{ gap: 7 }}>
        <Row gap={2}>{some.map((p, i) => <View key={p.label} style={cell(i, p.value)}><Num size={16} style={{ color: p.text ?? p.tint }}>{p.value}</Num></View>)}</Row>
        <Row gap={2}>{some.map((p, i) => <View key={p.label} style={[cell(i, p.value), { height: 9, backgroundColor: p.tint }, i === 0 && s.start, i === some.length - 1 && s.end]} />)}</Row>
        <Row gap={2}>{some.map((p, i) => <View key={p.label} style={cell(i, p.value)}><Label size={9.5} numberOfLines={1}>{p.label}</Label></View>)}</Row>
      </View>
    </Widget>
  )
}

const s = StyleSheet.create({
  numbers: { alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 14 },
  number: { flex: 1, gap: 7 },
  start: { borderTopLeftRadius: 3, borderBottomLeftRadius: 3 },
  end: { borderTopRightRadius: 3, borderBottomRightRadius: 3 },
})
