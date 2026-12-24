import { computeTeammates } from '@/lib/sidebar-stats'
import { computeYearStats } from '@/lib/standings'
import type { Player, SortKey } from '@/lib/types'
import { getSeasons } from '@/lib/utils'
import { useState } from 'react'
import { FormDots } from '~/ui/FormDots'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { Button, Card, Chips, Field, Label, Row, T } from '~/ui'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'name', label: 'Name' }, { value: 'played', label: 'Games' }, { value: 'won', label: 'Wins' },
  { value: 'winRate', label: 'Win rate' }, { value: 'recentForm', label: 'Form' },
]
const formPoints = (form: string) => [...form].reduce((sum, c) => sum + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0)

export default function Players() {
  return <LeagueScreen>{(view) => <Body {...view} />}</LeagueScreen>
}

function Body({ league, players, weeks, isAdmin, reload }: LeagueView) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('played')
  const [open, setOpen] = useState<string | null>(null)
  const [editing, setEditing] = useState<Player | 'new' | null>(null)

  const list = players
    .filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()))
    .sort((a, b) => sort === 'name' ? a.name.localeCompare(b.name)
      : sort === 'recentForm' ? formPoints(b.recentForm) - formPoints(a.recentForm)
      : b[sort] - a[sort] || a.name.localeCompare(b.name))

  return (
    <>
      <Field placeholder="Search players" value={search} onChangeText={setSearch} autoCorrect={false} />
      <Chips options={SORTS} value={sort} onChange={setSort} />
      {isAdmin && <Button kind="outline" title="Add player" onPress={() => setEditing('new')} />}
      {list.map((p) => (
        <PlayerRow key={p.playerId} player={p} weeks={weeks} sort={sort} open={open === p.name}
          onToggle={() => setOpen(open === p.name ? null : p.name)} onEdit={isAdmin ? () => setEditing(p) : undefined} />
      ))}
      {list.length === 0 && <T tone="muted" center>No players found.</T>}
      {editing && <PlayerEditor leagueId={league.id} player={editing === 'new' ? null : editing} onClose={() => { setEditing(null); reload() }} />}
    </>
  )
}

function PlayerRow({ player, weeks, sort, open, onToggle, onEdit }: {
  player: Player; weeks: LeagueView['weeks']; sort: SortKey; open: boolean; onToggle: () => void; onEdit?: () => void
}) {
  const [year, setYear] = useState('all')
  const years = getSeasons(weeks.filter((w) => w.status === 'played' && [...w.teamA, ...w.teamB].includes(player.name)))
  const stats = year === 'all' ? player : { ...player, ...computeYearStats(player.name, weeks, year) }
  const mates = open ? computeTeammates(player.name, weeks) : []
  const metric = sort === 'won' ? `${player.won} wins` : sort === 'winRate' ? `${player.winRate.toFixed(1)}%` : `${player.played} games`

  return (
    <Card onPress={onToggle} label={player.name}>
      <Row>
        <T weight="bold" size={16} style={{ flex: 1 }}>{player.name}</T>
        {player.mentality === 'goalkeeper' && <Label tone="amber">GK</Label>}
        {sort === 'recentForm' ? <FormDots form={player.recentForm} /> : <T weight="mono" tone="muted">{metric}</T>}
      </Row>
      {open && (
        <>
          {years.length > 1 && <Chips options={[{ value: 'all', label: 'All time' }, ...years.map((y) => ({ value: y, label: y }))]} value={year} onChange={setYear} />}
          <Row style={{ justifyContent: 'space-between' }}>
            <T weight="heading" size={28} tone="text">{`${stats.winRate.toFixed(1)}%`}</T>
            <FormDots form={stats.recentForm} />
          </Row>
          <T>{`${stats.played} played · ${stats.won} won · ${stats.drew} drawn · ${stats.lost} lost · ${stats.points} pts`}</T>
          <T tone="muted" size={13}>{`Team A ${player.timesTeamA} · Team B ${player.timesTeamB} · ${player.mentality}${player.strength ? ` · ${player.strength}` : ''}`}</T>
          {mates.length > 0 && <Label>Best with</Label>}
          {mates.slice(0, 5).map((m) => (
            <Row key={m.name}>
              <T style={{ flex: 1 }}>{m.name}</T>
              <T weight="mono" tone="muted">{`${m.winRate}% · ${m.played} games`}</T>
            </Row>
          ))}
          {onEdit && <Button small kind="outline" title="Edit player" onPress={onEdit} />}
        </>
      )}
    </Card>
  )
}
