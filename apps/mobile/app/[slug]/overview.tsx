import { dayNameToIndex, leagueNow } from '@/lib/dates'
import {
  computeInForm, computeMargins, computeQuarterlyTable, computeTeamAB, getLastResult, getQuarterStanding,
} from '@/lib/sidebar-stats'
import { formatWinner, ordinalSuffix } from '@/lib/standings'
import { getOverviewViewerCard, getNextMatchSeed } from '@/lib/utils'
import { router } from 'expo-router'
import { View } from 'react-native'
import { JoinCard } from '~/ui/JoinCard'
import { FormDots } from '~/ui/FormDots'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { NextMatch } from '~/ui/NextMatch'
import { Button, Card, Label, Row, T } from '~/ui'

export default function Overview() {
  return <LeagueScreen>{(league) => <Body {...league} />}</LeagueScreen>
}

function Body(view: LeagueView) {
  const { league, weeks, players, claim, tier, isAuthenticated } = view
  const linked = claim.playerName ? players.find((p) => p.name === claim.playerName) ?? null : null
  const card = getOverviewViewerCard({ isAuthenticated, tier, claimStatus: claim.status, hasLinkedPlayer: !!linked })
  const day = dayNameToIndex(league.day) ?? undefined
  const table = computeQuarterlyTable(weeks, leagueNow(), day, players.map((p) => p.name))
  const standing = getQuarterStanding(table.allEntries, linked?.name)
  const last = getLastResult(weeks)
  const form = computeInForm(players, weeks)
  const teams = computeTeamAB(weeks)
  const margins = computeMargins(weeks)

  return (
    <>
      <JoinCard {...view} />
      <NextMatch {...view} />

      {card === 'your-stats' && linked && (
        <Card>
          <Label>{`Your season · Q${table.displayQ} ${table.displayYear}`}</Label>
          <Row>
            <T weight="heading" size={28} tone="text">{standing ? ordinalSuffix(standing.position) : 'Unplaced'}</T>
            <View style={{ flex: 1 }} />
            <FormDots form={linked.recentForm} />
          </Row>
          <T tone="muted">{`${linked.won}W ${linked.drew}D ${linked.lost}L · ${linked.winRate.toFixed(1)}% win rate`}</T>
        </Card>
      )}
      {card === 'sign-in' && (
        <Card>
          <T weight="bold">Play in this league?</T>
          <Button title="Sign in" onPress={() => router.push('/sign-in')} />
        </Card>
      )}
      {card === 'link-profile' && (
        <Card>
          <T weight="bold">Link your player profile to see your own stats.</T>
          <Button title="Link profile" onPress={() => router.push('/account')} />
        </Card>
      )}

      <Card onPress={() => router.navigate(`/${league.slug}/honours`)} label="Quarter table">
        <Label>{table.quarterLabel}</Label>
        {table.entries.slice(0, 5).map((e, i) => (
          <Row key={e.name}>
            <T tone="faint" weight="mono" style={{ width: 22 }}>{i + 1}</T>
            <T style={{ flex: 1 }} weight={e.name === linked?.name ? 'bold' : 'body'} tone={e.name === linked?.name ? 'sky' : 'text2'}>{e.name}</T>
            <T weight="mono">{`${e.points} pts`}</T>
          </Row>
        ))}
        {table.entries.length === 0 && <T tone="muted">No games yet this quarter.</T>}
        <T tone="faint" size={12}>{`${table.gamesLeft} of ${table.gamesTotal} games left`}</T>
        {last && <T tone="faint" size={12}>{`Last result: ${formatWinner(last.winner)} · Week ${last.week}`}</T>}
      </Card>

      {form.length > 0 && (
        <Card>
          <Label>In form</Label>
          {form.map((p) => (
            <Row key={p.name}>
              <T style={{ flex: 1 }}>{p.name}</T>
              <FormDots form={p.recentForm} />
              <T weight="mono" style={{ width: 62, textAlign: 'right' }}>{`${p.ppg.toFixed(1)} PPG`}</T>
            </Row>
          ))}
        </Card>
      )}

      {teams.total > 0 && (
        <Card>
          <Label>Team A v Team B</Label>
          <Row style={{ justifyContent: 'space-between' }}>
            <T tone="sky" weight="bold">{`A ${teams.teamAWins}`}</T>
            <T tone="muted">{`${teams.draws} draws`}</T>
            <T tone="violet" weight="bold">{`B ${teams.teamBWins}`}</T>
          </Row>
        </Card>
      )}

      {margins.counted > 0 && (
        <Card>
          <Label>Winning margins</Label>
          <Row style={{ alignItems: 'flex-end', height: 70 }} gap={4}>
            {margins.buckets.map((n, i) => (
              <View key={i} style={{ flex: 1, alignItems: 'center' }}>
                <View style={{ width: '100%', height: Math.max(2, (44 * n) / Math.max(1, ...margins.buckets)), backgroundColor: '#38bdf8', borderRadius: 3 }} />
                <T tone="faint" size={10}>{i === 0 ? 'D' : i === 7 ? '7+' : String(i)}</T>
              </View>
            ))}
          </Row>
          <T tone="muted" size={13}>
            {[
              margins.avgWinMargin !== null && `Average win by ${margins.avgWinMargin.toFixed(1)}`,
              margins.biggestWin !== null && `biggest ${margins.biggestWin}`,
              margins.closeGamePct !== null && `${margins.closeGamePct}% close games`,
            ].filter(Boolean).join(' · ')}
          </T>
        </Card>
      )}
    </>
  )
}
