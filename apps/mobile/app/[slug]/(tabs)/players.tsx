import type { Player, SortKey } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Avatar, Button, Chips, color, Field, H, Icon, Num, Panel, Row, T } from '~/ui'
import { FormCircles } from '~/ui/FormDots'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { PlayerSheet } from '~/ui/PlayerSheet'
import { You } from '~/ui/QuarterTable'

/** Best first, and names from A. */
const SORTS: { value: SortKey; label: string }[] = [
  { value: 'winRate', label: 'Win rate' },
  { value: 'won', label: 'Wins' },
  { value: 'recentForm', label: 'Form' },
  { value: 'played', label: 'Played' },
  { value: 'name', label: 'Name' },
]

const formPoints = (form: string) => [...form].reduce((sum, c) => sum + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0)

function sortPlayers(players: Player[], key: SortKey): Player[] {
  return [...players].sort((a, b) => (
    key === 'name' ? 0
      : key === 'recentForm' ? formPoints(b.recentForm) - formPoints(a.recentForm)
      // One win from one game is 100%, so players still short of a fair sample go last.
      : key === 'winRate' ? Number(b.qualified) - Number(a.qualified) || b.winRate - a.winRate
      : b[key] - a[key]
  ) || a.name.localeCompare(b.name))
}

export default function Players() {
  return <LeaguePage title="Players">{(view) => <Body {...view} />}</LeaguePage>
}

function Body({ league, players, weeks, claim, isAdmin, reload }: LeagueView) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('winRate')
  const [open, setOpen] = useState<Player | null>(null)
  const [editing, setEditing] = useState<Player | 'new' | null>(null)

  const query = search.trim().toLowerCase()
  const list = sortPlayers(players.filter((p) => p.name.toLowerCase().includes(query)), sort)

  return (
    <>
      <Row>
        <View style={{ flex: 1 }}>
          <Field placeholder="Search players" value={search} onChangeText={setSearch} autoCorrect={false} style={{ paddingLeft: 41, minHeight: 44 }} />
          <View pointerEvents="none" style={s.search}><Icon name="search" size={18} tint={color.muted} /></View>
        </View>
        {isAdmin && <Button small kind="outline" title="Add" label="Add a player" icon={<Icon name="user-plus" size={18} tint={color.text3} stroke={2.1} />} onPress={() => setEditing('new')} />}
      </Row>
      <Chips options={SORTS} value={sort} onChange={setSort} />
      {list.length === 0 ? <T tone="muted" center style={{ paddingVertical: 24 }}>{query ? 'No players match your search.' : 'No players yet.'}</T> : (
        <Panel>
          {list.map((p, i) => <PlayerRow key={p.playerId} player={p} first={i === 0} leads={i === 0 && !query && sort !== 'name'} sort={sort} me={p.name === claim.playerName} onPress={() => setOpen(p)} />)}
        </Panel>
      )}
      {open && !editing && <PlayerSheet player={open} weeks={weeks} onEdit={isAdmin ? () => setEditing(open) : undefined} onClose={() => setOpen(null)} />}
      {editing && <PlayerEditor leagueId={league.id} player={editing === 'new' ? null : editing} onClose={() => { setEditing(null); setOpen(null); reload() }} />}
    </>
  )
}

function PlayerRow({ player, first, leads, sort, me, onPress }: { player: Player; first: boolean; leads: boolean; sort: SortKey; me: boolean; onPress: () => void }) {
  const [value, unit, spoken] = sort === 'won' ? [player.won, '', 'wins'] : sort === 'played' ? [player.played, '', 'games'] : [Math.round(player.winRate), '%', 'win rate']
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`${player.name}${me ? ', you' : ''}, ${value}${unit} ${spoken}`} onPress={onPress}
      style={({ pressed }) => [s.row, !first && { borderTopWidth: 1, borderColor: color.borderSoft }, pressed && { backgroundColor: color.surface2 }]}>
      <Avatar name={player.name} size={44} lime={leads} />
      <View style={{ flex: 1, gap: 6 }}>
        <Row gap={7}>
          <H header={false} numberOfLines={1} style={{ flexShrink: 1 }}>{player.name}</H>
          {me && <You tint={color.sky} />}
        </Row>
        <FormCircles form={player.recentForm} size={16} />
      </View>
      <Num size={22} tone={leads ? 'lime' : 'text'}>{value}{unit ? <Num size={14} tone={leads ? 'lime' : 'text'}>{unit}</Num> : null}</Num>
    </Pressable>
  )
}

const s = StyleSheet.create({
  search: { position: 'absolute', left: 14, top: 0, bottom: 0, justifyContent: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 67, paddingHorizontal: 16, paddingVertical: 8 },
})
