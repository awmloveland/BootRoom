// Mirrors components/PublicPlayerList.tsx and PlayerCard.tsx.
import { computeTeammates } from '@/lib/sidebar-stats'
import { computeYearStats } from '@/lib/standings'
import type { Player, SortKey } from '@/lib/types'
import { getSeasons } from '@/lib/utils'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Button, cardShadow, Chips, color, Field, Icon, Label, radius, Row, T, type Tone } from '~/ui'
import { FormCircles, FormDots } from '~/ui/FormDots'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { TeammatesChart } from '~/ui/TeammatesChart'
import { Divider, SplitBar } from '~/ui/Widget'

/** Each order, its direction labels (ascending, descending) and the way round it starts. */
const SORTS: { value: SortKey; label: string; directions: [string, string]; ascending?: boolean }[] = [
  { value: 'won', label: 'Won', directions: ['Low–High', 'High–Low'] },
  { value: 'recentForm', label: 'Last 5', directions: ['Worst–Best', 'Best–Worst'] },
  { value: 'played', label: 'Played', directions: ['Low–High', 'High–Low'] },
  { value: 'winRate', label: 'Win Rate', directions: ['Low–High', 'High–Low'] },
  { value: 'name', label: 'Name', directions: ['A–Z', 'Z–A'], ascending: true },
]

const formPoints = (form: string) => [...form].reduce((sum, c) => sum + (c === 'W' ? 3 : c === 'D' ? 1 : 0), 0)

function sortPlayers(players: Player[], key: SortKey, ascending: boolean): Player[] {
  const direction = ascending ? 1 : -1
  return [...players].sort((a, b) => direction * (
    key === 'name' ? a.name.localeCompare(b.name)
      : key === 'recentForm' ? formPoints(a.recentForm) - formPoints(b.recentForm)
      : a[key] - b[key]
  ))
}

export default function Players() {
  return <LeagueScreen claimBanner>{(view) => <Body {...view} />}</LeagueScreen>
}

function Body({ league, players, weeks, isAdmin, reload }: LeagueView) {
  const [search, setSearch] = useState('')
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({ key: 'won', ascending: false })
  // Starts with the top card open, so the list does not land fully collapsed.
  const [open, setOpen] = useState<string | null>(() => sortPlayers(players, 'won', false)[0]?.name ?? null)
  const [editing, setEditing] = useState<Player | 'new' | null>(null)

  const query = search.trim().toLowerCase()
  const found = players.filter((p) => p.name.toLowerCase().includes(query))
  const list = sortPlayers(found, sort.key, sort.ascending)
  const option = SORTS.find((o) => o.value === sort.key)!

  function apply(key: SortKey, ascending: boolean) {
    setSort({ key, ascending })
    setOpen(sortPlayers(found, key, ascending)[0]?.name ?? null)
  }

  return (
    <>
      <View style={s.toolbar}>
        <View>
          <Field placeholder="Search players…" value={search} onChangeText={setSearch} autoCorrect={false} style={{ paddingLeft: 36 }} />
          <View pointerEvents="none" style={s.search}><Icon name="search" size={14} tint={color.faint} /></View>
        </View>
        <Divider style={{ marginHorizontal: -12 }} />
        <Row>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 6, alignItems: 'center' }}>
            <Label tone="ghost" style={{ marginRight: 4 }}>Sort</Label>
            {SORTS.map((o) => {
              const on = o.value === sort.key
              return (
                <Pressable key={o.value} accessibilityRole="button" accessibilityLabel={`Sort by ${o.label}`} accessibilityState={{ selected: on }}
                  hitSlop={{ top: 8, bottom: 8 }} onPress={() => { if (!on) apply(o.value, !!o.ascending) }} style={[s.sort, on && s.sortOn]}>
                  <Label size={9.5} track={0.12} tone={on ? 'skyInk' : 'muted'}>{o.label}</Label>
                </Pressable>
              )
            })}
          </ScrollView>
          <Pressable accessibilityRole="button" accessibilityLabel={`Sort direction, ${option.directions[sort.ascending ? 0 : 1]}`} hitSlop={8}
            onPress={() => apply(sort.key, !sort.ascending)} style={[s.sort, { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: color.surface2 }]}>
            <Icon name={sort.ascending ? 'arrow-up' : 'arrow-down'} size={12} stroke={2.2} />
            <Label size={9.5} track={0.1} tone="muted">{option.directions[sort.ascending ? 0 : 1]}</Label>
          </Pressable>
        </Row>
      </View>
      {isAdmin && <Button small kind="outline" title="Add player" icon={<Icon name="plus" size={13} tint={color.text3} />} onPress={() => setEditing('new')} />}

      {list.map((p) => (
        <PlayerCard key={p.playerId} player={p} weeks={weeks} sort={sort.key} open={open === p.name}
          onToggle={() => setOpen(open === p.name ? null : p.name)} onEdit={isAdmin ? () => setEditing(p) : undefined} />
      ))}
      {list.length === 0 && <T size={13} tone="faint" center style={{ paddingVertical: 16 }}>{query ? 'No players match your search' : 'No players'}</T>}
      {editing && <PlayerEditor leagueId={league.id} name={editing === 'new' ? null : editing.name} existing={players.map((p) => p.name)} onClose={() => { setEditing(null); reload() }} />}
    </>
  )
}

function Metric({ player, sort }: { player: Player; sort: SortKey }) {
  if (sort === 'recentForm' && player.recentForm) return <FormDots form={player.recentForm} />
  const [value, label] = sort === 'won' ? [player.won, 'wins'] : sort === 'winRate' ? [`${player.winRate.toFixed(1)}%`, 'win rate'] : [player.played, 'games']
  return (
    <Label weight="monoRegular" size={10} track={0.1} tone="muted"><T weight="mono" size={13} tone="text">{value}</T>{` ${label}`}</Label>
  )
}

function PlayerCard({ player, weeks, sort, open, onToggle, onEdit }: {
  player: Player; weeks: LeagueView['weeks']; sort: SortKey; open: boolean; onToggle: () => void; onEdit?: () => void
}) {
  return (
    <View style={[s.card, open && s.cardOpen]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={({ pressed }) => [s.head, pressed && { backgroundColor: color.surface2 }]}>
        <T weight="bold" size={14} tone="text" numberOfLines={1} style={{ flex: 1 }}>{player.name}</T>
        <Metric player={player} sort={sort} />
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.faint} />
      </Pressable>
      {open && <Details player={player} weeks={weeks} />}
      {open && onEdit && (
        <Row style={s.admin}>
          <Label tone="ghost">Admin</Label>
          <Pressable accessibilityRole="button" accessibilityLabel={`Edit ${player.name}`} hitSlop={14} onPress={onEdit} style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="pencil" size={14} tint={color.sky} />
            <T weight="heading" size={13} tone="sky">Edit player</T>
          </Pressable>
        </Row>
      )}
    </View>
  )
}

function Details({ player, weeks }: { player: Player; weeks: LeagueView['weeks'] }) {
  const [year, setYear] = useState('all')
  const years = getSeasons(weeks.filter((w) => w.status === 'played' && [...w.teamA, ...w.teamB].includes(player.name)))
  const stats = year === 'all' ? player : { ...player, ...computeYearStats(player.name, weeks, year) }
  // All-time, whichever year is picked.
  const teammates = computeTeammates(player.name, weeks)
  const results: { count: number; tint: string; tone: Tone; label: string }[] = [
    { count: stats.won, tint: color.sky, tone: 'sky', label: 'Won' },
    { count: stats.drew, tint: color.draw, tone: 'muted', label: 'Drawn' },
    { count: stats.lost, tint: color.red, tone: 'red', label: 'Lost' },
  ]
  const played = results.filter((r) => r.count > 0)

  return (
    <View style={s.body}>
      {years.length > 1 && <Chips options={[{ value: 'all', label: 'All Time' }, ...years.map((y) => ({ value: y, label: y }))]} value={year} onChange={setYear} />}
      <Row gap={20} style={{ flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'flex-start', rowGap: 14 }}>
        <View style={{ gap: 4 }}>
          <Label>Win Rate</Label>
          <T weight="mono" size={30} tone="sky" maxFontSizeMultiplier={1.2} style={s.big}>{stats.winRate.toFixed(1)}<T weight="mono" size={14} tone="sky">%</T></T>
        </View>
        <Row gap={22} style={{ alignItems: 'flex-start' }}>
          <View style={{ gap: 4, alignItems: 'flex-end' }}>
            <Label>Played</Label>
            <T weight="mono" size={30} tone="text" maxFontSizeMultiplier={1.2} style={s.big}>{stats.played}</T>
          </View>
          <View style={{ gap: 8 }}>
            <Label>Last 5</Label>
            <FormCircles form={stats.recentForm ?? ''} />
          </View>
        </Row>
      </Row>

      <View style={s.section}>
        <Label>Results</Label>
        <Row gap={2}>{played.map((r) => <T key={r.label} weight="mono" size={11} tone={r.tone} style={{ flex: r.count }}>{r.count}</T>)}</Row>
        <SplitBar height={8} parts={results.map((r) => ({ value: r.count, tint: r.tint }))} />
        <Row gap={2}>{played.map((r) => <Label key={r.label} weight="monoRegular" size={8.5} track={0.1} numberOfLines={1} style={{ flex: r.count, minWidth: r.count / stats.played < 0.12 ? 34 : undefined }}>{r.label}</Label>)}</Row>
      </View>

      <View style={s.section}>
        <Label>Team Split</Label>
        <Row style={{ justifyContent: 'space-between' }}>
          <T weight="mono" size={11} tone="skyLight">{stats.timesTeamA}</T>
          <T weight="mono" size={11} tone="violetLight">{stats.timesTeamB}</T>
        </Row>
        <SplitBar height={8} parts={[{ value: stats.timesTeamA || 1, tint: color.sky }, { value: stats.timesTeamB || 1, tint: color.violet }]} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Label weight="monoRegular" size={8.5} track={0.14}>Team A</Label>
          <Label weight="monoRegular" size={8.5} track={0.14}>Team B</Label>
        </Row>
      </View>

      <View style={[s.section, { gap: 12 }]}>
        <Row style={{ justifyContent: 'space-between', flexWrap: 'wrap', rowGap: 4 }}>
          <Label>Win % with teammates</Label>
          <Label weight="monoRegular" size={8.5} track={0.14} tone="ghost">Min 5 together</Label>
        </Row>
        {teammates.length > 0 ? <TeammatesChart playerName={player.name} teammates={teammates} />
          : <T size={12} tone="faint" center style={s.nobody}>{`Nobody has played 5 games with ${player.name.split(' ')[0]} yet.`}</T>}
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  toolbar: { gap: 12, padding: 12, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, boxShadow: cardShadow, overflow: 'hidden' },
  search: { position: 'absolute', left: 12, top: 0, bottom: 0, justifyContent: 'center' },
  sort: { minHeight: 28, justifyContent: 'center', borderWidth: 1, borderColor: color.border, borderRadius: radius.control, paddingHorizontal: 11 },
  sortOn: { borderColor: color.sky, backgroundColor: color.sky },
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  cardOpen: { borderColor: color.borderActive, boxShadow: cardShadow },
  head: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 46, paddingHorizontal: 18, paddingVertical: 12 },
  body: { gap: 16, borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 18, paddingVertical: 16 },
  big: { letterSpacing: -0.9, lineHeight: 34 },
  section: { gap: 5, borderTopWidth: 1, borderColor: color.border, paddingTop: 14 },
  nobody: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.control, paddingHorizontal: 12, paddingVertical: 16 },
  admin: { justifyContent: 'space-between', borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 18, paddingVertical: 10 },
})
