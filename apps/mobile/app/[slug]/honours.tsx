import { buildTableShareText, quarterRangeLabel, tableShareKey, tableTitle, tableProgress, withShareLink } from '@/lib/shareText'
import { computeAllQuarters, computeQuarterlyTable, seasonTablesFrom } from '@/lib/sidebar-stats'
import { formatPointsPerGame } from '@/lib/standings'
import { leagueNow } from '@/lib/dates'
import { useState } from 'react'
import { router } from 'expo-router'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { Button, Card, Chips, Label, Row, T } from '~/ui'
import { send } from '~/ui/share'

export default function Seasons() {
  return (
    <LeagueScreen>
      {(view) => (view.tier === 'public' ? <MembersOnly signedIn={view.isAuthenticated} /> : <Body {...view} />)}
    </LeagueScreen>
  )
}

export function MembersOnly({ signedIn }: { signedIn: boolean }) {
  return (
    <Card>
      <T weight="bold">For league members</T>
      <T tone="muted">{signedIn ? 'Ask to join this league on the Overview tab.' : 'Sign in to see this.'}</T>
      {!signedIn && <Button title="Sign in" onPress={() => router.push('/sign-in')} />}
    </Card>
  )
}

function Body({ league, weeks, share, dayIndex, claim }: LeagueView) {
  const [picked, setPicked] = useState<string | null>(null)
  const now = leagueNow()
  const tables = seasonTablesFrom(computeAllQuarters(weeks, now, dayIndex), computeQuarterlyTable(weeks, now, dayIndex))
  const years = [...new Set(tables.map((t) => String(t.year)))]
  const year = picked && years.includes(picked) ? picked : years[0]

  if (tables.length === 0) return <T tone="muted" center>No games recorded yet.</T>

  return (
    <>
      {years.length > 1 && <Chips options={years.map((y) => ({ value: y, label: y }))} value={year} onChange={setPicked} />}
      {tables.filter((t) => String(t.year) === year).map((table) => (
        <Card key={tableShareKey(table)}>
          <Label tone={table.live ? 'sky' : 'faint'}>{tableTitle(table)}</Label>
          {table.champion && <T weight="heading" size={20} tone="amber">{`Champion: ${table.champion}`}</T>}
          {table.dateRange && <T tone="faint" size={12}>{quarterRangeLabel(table.dateRange, table.gamesPlayed)}</T>}
          <T tone="faint" size={12}>{tableProgress(table)}</T>
          <Row><Label>Player</Label><Row style={{ flex: 1, justifyContent: 'flex-end' }}><Label>P · W D L · GD · Pts</Label></Row></Row>
          {table.entries.map((e, i) => (
            <Row key={e.name}>
              <T weight="mono" tone="faint" style={{ width: 22 }}>{i + 1}</T>
              <T style={{ flex: 1 }} weight={e.name === claim.playerName ? 'bold' : 'body'} tone={e.name === claim.playerName ? 'sky' : 'text2'} numberOfLines={1}>{e.name}</T>
              <T size={12} tone="muted">{`${e.played} · ${e.won} ${e.drew} ${e.lost} · ${e.goalDiff > 0 ? '+' : ''}${e.goalDiff}`}</T>
              <T weight="mono" style={{ width: 34, textAlign: 'right' }}>{e.points}</T>
            </Row>
          ))}
          {table.entries[0] && <T tone="faint" size={12}>{`Leader: ${formatPointsPerGame(table.entries[0])} points per game`}</T>}
          <Button small kind="outline" title="Share table" onPress={() => send(withShareLink(
            buildTableShareText({ leagueName: league.name, leagueSlug: league.slug, table }),
            share.tableUrls[tableShareKey(table)],
          ))} />
        </Card>
      ))}
    </>
  )
}
