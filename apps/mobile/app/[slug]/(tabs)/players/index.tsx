import type { Player, SortKey } from '@/lib/types'
import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Avatar, Button, Chips, color, Field, H, Icon, Label, ListRow, Num, Row, T } from '~/ui'
import { FormLetters } from '~/ui/FormDots'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { You } from '~/ui/QuarterTable'

const SORTS: { value: SortKey; label: string }[] = [
  { value: 'won', label: 'Won' },
  { value: 'recentForm', label: 'Last 5' },
  { value: 'played', label: 'Played' },
  { value: 'winRate', label: 'Win rate' },
  { value: 'name', label: 'Name' },
]

const formPoints = (form: string) => [...form].reduce((sum, c) => sum + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0)

/** Names start from A, everything else from the most. Flipping leaves players short of a fair sample last. */
function sortPlayers(players: Player[], key: SortKey, flipped: boolean): Player[] {
  const way = flipped ? -1 : 1
  return [...players].sort((a, b) => {
    if (key === 'name') return way * a.name.localeCompare(b.name)
    // One win from one game is 100%.
    if (key === 'winRate' && a.qualified !== b.qualified) return Number(b.qualified) - Number(a.qualified)
    const by = key === 'recentForm' ? formPoints(b.recentForm) - formPoints(a.recentForm) : b[key] - a[key]
    return way * by || a.name.localeCompare(b.name)
  })
}

export default function Players() {
  return <LeaguePage title="Players" gap={10}>{(view) => <Body {...view} />}</LeaguePage>
}

function Body({ league, players, claim, isAdmin, reload }: LeagueView) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<SortKey>('won')
  const [flipped, setFlipped] = useState(false)
  const [adding, setAdding] = useState(false)

  const query = search.trim().toLowerCase()
  const list = sortPlayers(players.filter((p) => p.name.toLowerCase().includes(query)), sort, flipped)
  const up = (sort === 'name') !== flipped

  return (
    <>
      <Row>
        <View style={{ flex: 1 }}>
          <Field placeholder="Search players" value={search} onChangeText={setSearch} autoCorrect={false} style={{ paddingLeft: 41, minHeight: 44 }} />
          <View pointerEvents="none" style={s.search}><Icon name="search" size={18} tint={color.muted} /></View>
        </View>
        {isAdmin && <Button small kind="outline" title="Add" label="Add a player" icon="user-plus" onPress={() => setAdding(true)} />}
      </Row>
      <Chips value={sort}
        options={SORTS.map((o) => (o.value === sort ? { ...o, icon: up ? 'arrow-up' : 'arrow-down', spoken: `${o.label}, ${up ? 'lowest' : 'highest'} first` } : o))}
        onChange={(key) => { setFlipped(key === sort && !flipped); setSort(key) }} />
      {list.length === 0 ? <T tone="muted" center style={{ paddingVertical: 24 }}>{query ? 'No players match your search.' : 'No players yet.'}</T>
        : list.map((p) => <PlayerCard key={p.playerId} player={p} sort={sort} me={p.name === claim.playerName} onPress={() => router.push(`/${league.slug}/players/${p.playerId}` as Href)} />)}
      {adding && <PlayerEditor leagueId={league.id} player={null} onClose={() => { setAdding(false); reload() }} />}
    </>
  )
}

function PlayerCard({ player, sort, me, onPress }: { player: Player; sort: SortKey; me: boolean; onPress: () => void }) {
  const [value, unit] = sort === 'played' ? [player.played, player.played === 1 ? 'game' : 'games']
    : sort === 'winRate' ? [Math.round(player.winRate), '%']
    : sort === 'recentForm' ? [formPoints(player.recentForm), 'pts']
    : [player.won, player.won === 1 ? 'win' : 'wins']
  return (
    <ListRow card minHeight={66} onPress={onPress} label={`${player.name}${me ? ', you' : ''}, ${value} ${unit}`}
      left={<Avatar name={player.name} size={40} />}
      title={
        <Row gap={7}>
          <H header={false} numberOfLines={1} style={{ flexShrink: 1 }}>{player.name}</H>
          {me && <You tint={color.sky} />}
        </Row>
      }
      sub={<View style={{ marginTop: 3 }}><FormLetters form={player.recentForm} /></View>}
      right={<Row gap={5} style={{ alignItems: 'baseline' }}><Num size={20}>{value}</Num><Label size={10}>{unit}</Label></Row>}
    />
  )
}

const s = StyleSheet.create({
  search: { position: 'absolute', left: 14, top: 0, bottom: 0, justifyContent: 'center' },
})
