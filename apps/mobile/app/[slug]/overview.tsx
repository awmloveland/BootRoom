import { leagueNow } from '@/lib/dates'
import {
  computeInForm, computeMargins, computeQuarterlyTable, computeTeamAB, computeTeammates, getLastResult, getQuarterStanding,
  MIN_FORM_GAMES, MIN_STATS_GAMES, type QuarterlyTableResult, type QuarterStanding,
} from '@/lib/sidebar-stats'
import { ordinalSuffix } from '@/lib/standings'
import type { Player, Week } from '@/lib/types'
import { getOverviewViewerCard } from '@/lib/utils'
import { router } from 'expo-router'
import { StyleSheet, View } from 'react-native'
import { alpha, Button, cardShadow, color, Icon, type IconName, Label, radius, Row, T } from '~/ui'
import { FormDots } from '~/ui/FormDots'
import { Glow, Wash } from '~/ui/Glow'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { Format } from '~/ui/MatchCard'
import { NextMatch } from '~/ui/NextMatch'
import { ChampionBox, QuarterProgress, TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { TeammatesChart } from '~/ui/TeammatesChart'
import { AllTime, Divider, EmptyState, SplitBar, Widget } from '~/ui/Widget'

export default function Overview() {
  return <LeagueScreen>{(league) => <Body {...league} />}</LeagueScreen>
}

function Body(view: LeagueView) {
  const { weeks, players, claim, tier, isAuthenticated, dayIndex } = view
  const linked = claim.playerName ? players.find((p) => p.name === claim.playerName) ?? null : null
  const card = getOverviewViewerCard({ isAuthenticated, tier, claimStatus: claim.status, hasLinkedPlayer: !!linked })
  const table = computeQuarterlyTable(weeks, leagueNow(), dayIndex, players.map((p) => p.name))
  const standing = getQuarterStanding(table.allEntries, linked?.name)

  return (
    <>
      <NextMatch view={view} on="overview" />
      {card === 'your-stats' && linked && (
        <YourStats player={linked} standing={standing} quarterLabel={`Q${table.displayQ} ${table.displayYear}`} weeks={weeks} />
      )}
      {card === 'sign-in' && (
        <Prompt title="Sign in to see your stats" body="Win rate, form and where you sit in the table." action="Log in" onPress={() => router.push('/sign-in')} />
      )}
      {card === 'link-profile' && (
        <Prompt accent title="Have you played in this league before?" body="Link your account to your player profile to see your stats and match history."
          action="Link profile" onPress={() => router.push('/account')} />
      )}
      <TableCard table={table} standing={standing} last={getLastResult(weeks)} />
      <InForm players={players} weeks={weeks} />
      <HeadToHead weeks={weeks} linked={linked} />
      <Margins weeks={weeks} />
      {!players.some((p) => p.played >= MIN_FORM_GAMES) && <MoreStats />}
    </>
  )
}

function Prompt({ title, body, action, onPress, accent }: { title: string; body: string; action: string; onPress: () => void; accent?: boolean }) {
  return (
    <Row gap={14} style={[s.prompt, accent && { borderColor: alpha(color.sky, 35), backgroundColor: '#0d1e2e' }]}>
      <View style={{ flex: 1, gap: 6 }}>
        <T weight="heading" size={accent ? 15 : 16} tone="text" style={{ letterSpacing: -0.3 }}>{title}</T>
        <T size={12} tone="muted">{body}</T>
      </View>
      <Button small kind={accent ? 'primary' : 'outline'} title={action} onPress={onPress} />
    </Row>
  )
}

function YourStats({ player, standing, quarterLabel, weeks }: { player: Player; standing: QuarterStanding | null; quarterLabel: string; weeks: Week[] }) {
  const teammates = computeTeammates(player.name, weeks)
  const tiles = [
    { value: String(Math.round(player.winRate)), unit: '%', label: 'Win rate' },
    { value: String(player.played), label: 'Played' },
    { value: (player.played > 0 ? player.points / player.played : 0).toFixed(1), label: 'Pts / game' },
  ]
  return (
    <View style={s.stats}>
      <Glow spots={[{ tint: color.sky, opacity: 0.16, x: '12%', y: '0%', r: '45%' }, { tint: color.lime, opacity: 0.1, x: '90%', y: '100%', r: '40%' }]} />
      <Row style={s.statsHead}>
        <Label accessibilityRole="header" tone="muted">Your stats</Label>
        <AllTime />
      </Row>
      <View style={{ padding: 16, gap: 14 }}>
        <Row gap={12} style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1, gap: 5 }}>
            <T weight="heading" size={20} tone="text" numberOfLines={1} style={{ letterSpacing: -0.5 }}>{player.name}</T>
            <Label weight="monoRegular" size={9.5} track={0.12} tone="muted">
              {`${player.mentality === 'goalkeeper' ? 'GK · ' : ''}${player.won}W · ${player.drew}D · ${player.lost}L`}
            </Label>
          </View>
          {/* Before the quarter's first game the table is the roster at zero: no place to show. */}
          {standing && standing.entry.played > 0 && (
            <View style={{ alignItems: 'flex-end', gap: 3 }}>
              <T weight="mono" size={32} tone="sky" maxFontSizeMultiplier={1.2} style={{ letterSpacing: -1.3, lineHeight: 36 }}>
                {standing.position}<T weight="mono" size={14} tone="sky">{ordinalSuffix(standing.position)}</T>
              </T>
              <Label weight="monoRegular" size={9.5} track={0.12} tone="muted">{`${quarterLabel}${standing.jointTop ? ' · Joint top' : ''}`}</Label>
            </View>
          )}
        </Row>
        <Row style={{ alignItems: 'stretch' }}>
          {tiles.map((t) => (
            <View key={t.label} accessible style={s.tile}>
              <T weight="mono" size={20} tone="text" maxFontSizeMultiplier={1.2} style={{ letterSpacing: -0.6 }}>
                {t.value}{t.unit ? <T weight="mono" size={11} tone="text">{t.unit}</T> : null}
              </T>
              <Label size={8} track={0.16}>{t.label}</Label>
            </View>
          ))}
        </Row>
        <Row style={{ justifyContent: 'space-between' }}>
          <Label size={8.5} track={0.16}>Recent form</Label>
          <FormDots form={player.recentForm} size={12} gap={6} />
        </Row>
      </View>
      {teammates.length > 0 && (
        <View style={s.mates}>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label size={8.5} track={0.16}>Win % with teammates</Label>
            <Label weight="monoRegular" size={8.5} track={0.14} tone="ghost">Min 5 together</Label>
          </Row>
          <TeammatesChart playerName={player.name} teammates={teammates} />
        </View>
      )}
    </View>
  )
}

const RESULT = {
  teamA: { label: 'Team A won', tone: 'skyLight', wash: color.sky },
  teamB: { label: 'Team B won', tone: 'violetLight', wash: color.violet },
  draw: { label: 'Drawn', tone: 'muted', wash: null },
  dnf: { label: 'Did not finish', tone: 'muted', wash: null },
} as const

function LastResult({ week }: { week: Week }) {
  const kind = week.status === 'dnf' ? 'dnf' : week.winner
  if (!kind) return null
  const look = RESULT[kind]
  const margin = look.wash && week.goal_difference ? week.goal_difference : null
  return (
    <View style={s.last}>
      {look.wash && <Wash tint={look.wash} />}
      <Row gap={12} style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        <View style={{ flex: 1, gap: 6 }}>
          <Label>{`Last result · Week ${week.week}`}</Label>
          <T weight="heading" size={18} tone={look.tone} style={{ letterSpacing: -0.45 }}>{look.label}</T>
          <Label weight="monoRegular" size={9.5} track={0.14} tone="muted">
            {week.date}{week.format ? <> · <Format format={week.format} /></> : null}
          </Label>
        </View>
        {margin !== null && (
          <View style={{ alignItems: 'flex-end' }}>
            <T weight="mono" size={28} tone="text" maxFontSizeMultiplier={1.2} style={{ letterSpacing: -1.1 }}>{`+${margin}`}</T>
            <Label size={8}>{margin === 1 ? 'Goal' : 'Goals'}</Label>
          </View>
        )}
      </Row>
    </View>
  )
}

function TableCard({ table, standing, last }: { table: QuarterlyTableResult; standing: QuarterStanding | null; last: Week | null }) {
  const rows = tableRows(table.entries, standing)
  return (
    <View style={s.table}>
      {last && <LastResult week={last} />}
      <Row style={s.tableHead}><TableHead title={`League table · Q${table.displayQ} ${table.displayYear}`} /></Row>
      <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
        {rows.length === 0 ? <EmptyState message="No games played yet" /> : <TableRows rows={rows} highlight={standing?.entry.name ?? null} />}
        {table.entries.length > 0 && (table.gamesLeft > 0 || table.isHoldover) && <QuarterProgress gamesLeft={table.gamesLeft} gamesTotal={table.gamesTotal} />}
        {table.lastChampion && table.lastQ !== null && table.lastYear !== null && (
          <>
            <Divider style={{ marginTop: 10, marginBottom: 12 }} />
            <ChampionBox label={`Q${table.lastQ} ${table.lastYear} Champion`} name={table.lastChampion} points={table.lastChampionPoints} />
          </>
        )}
      </View>
    </View>
  )
}

function InForm({ players, weeks }: { players: Player[]; weeks: Week[] }) {
  const [first, ...rest] = computeInForm(players, weeks)
  if (!first) return null
  return (
    <Widget title="Most In Form" right={<Label size={8} track={0.12} tone="ghost">Last 5 games</Label>} bodyStyle={{ gap: 12 }}>
      <View style={{ gap: 6 }}>
        <Label size={8.5} tone="sky">{"The Gaffer's Pick"}</Label>
        <T weight="heading" size={16} tone="text" style={{ letterSpacing: -0.32 }}>{first.name}</T>
        <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <FormDots form={first.recentForm} />
          <View style={{ alignItems: 'flex-end' }}>
            <T weight="mono" size={22} tone="sky" maxFontSizeMultiplier={1.2} style={{ letterSpacing: -0.66 }}>{first.ppg.toFixed(1)}</T>
            <Label size={8} track={0.16}>pts / game</Label>
          </View>
        </Row>
      </View>
      {rest.length > 0 && (
        <>
          <Divider />
          <View style={{ gap: 10 }}>
            {rest.map((p, i) => (
              <Row key={p.name}>
                <T weight="monoRegular" size={10} tone="ghost" style={{ width: 14 }}>{i + 2}</T>
                <T size={12.5} tone="text3" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
                <FormDots form={p.recentForm} size={10} gap={4} />
                <View style={s.ppg}><T weight="mono" size={9.5} tone="muted" maxFontSizeMultiplier={1.4}>{p.ppg.toFixed(1)}</T></View>
              </Row>
            ))}
          </View>
        </>
      )}
    </Widget>
  )
}

function HeadToHead({ weeks, linked }: { weeks: Week[]; linked: Player | null }) {
  const { teamAWins, draws, teamBWins, total } = computeTeamAB(weeks)
  if (total < MIN_STATS_GAMES) return null
  return (
    <Widget title="Head to Head" right={<AllTime />} bodyStyle={{ gap: 8 }}>
      <Row gap={10} style={{ alignItems: 'baseline' }}>
        <Label track={0.16} tone="skyLight" style={{ flex: 1 }}>Team A</Label>
        <T weight="mono" size={18} tone="skyLight">{teamAWins}</T>
        <T weight="monoRegular" size={11} tone="ghost">{`${draws}D`}</T>
        <T weight="mono" size={18} tone="violetLight">{teamBWins}</T>
        <Label track={0.16} tone="violetLight" style={{ flex: 1, textAlign: 'right' }}>Team B</Label>
      </Row>
      <SplitBar parts={[{ value: teamAWins, tint: color.sky }, { value: draws, tint: color.border }, { value: teamBWins, tint: color.violet }]} />
      {linked && (
        <Label weight="monoRegular" size={8.5} track={0.14}>
          {'You have played '}<Label size={8.5} track={0.14} tone="skyLight">{linked.timesTeamA}</Label>{' for A · '}
          <Label size={8.5} track={0.14} tone="violetLight">{linked.timesTeamB}</Label>{' for B'}
        </Label>
      )}
    </Widget>
  )
}

const MARGIN_LABELS = ['D', '1', '2', '3', '4', '5', '6', '7+']

function Margins({ weeks }: { weeks: Week[] }) {
  const { avgWinMargin, biggestWin, buckets, modeMargin, closeGamePct, counted } = computeMargins(weeks)
  if (counted === 0 || weeks.filter((w) => w.status === 'played').length < MIN_STATS_GAMES) return null
  const most = Math.max(...buckets)
  const spoken = buckets.map((n, i) => `${i === 0 ? 'draws' : `${MARGIN_LABELS[i]} goals`} ${n}`).join(', ')
  return (
    <Widget title="Winning Margins" right={<AllTime />}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 14 }}>
        <View style={{ gap: 4 }}>
          <T weight="heading" size={34} tone="text" maxFontSizeMultiplier={1.2} style={{ lineHeight: 38 }}>{avgWinMargin === null ? '-' : avgWinMargin.toFixed(1)}</T>
          <Label weight="monoRegular" size={8.5} track={0.14}>Avg goals per win</Label>
        </View>
        {biggestWin !== null && (
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <T weight="heading" size={15} tone="lime">{`+${biggestWin}`}</T>
            <Label weight="monoRegular" size={8.5} track={0.14}>Biggest</Label>
          </View>
        )}
      </Row>
      <Row gap={5} style={{ alignItems: 'flex-end' }}>
        <View accessible accessibilityLabel={`Winning margins: ${spoken}`} style={s.chart}>
          {buckets.map((n, i) => (
            <View key={i} style={{ flex: 1, gap: 5 }}>
              <View style={{ height: 56, justifyContent: 'flex-end' }}>
                {n > 0 && <View style={[s.bar, { height: `${(n / most) * 100}%`, backgroundColor: i === 0 ? color.borderActive : i === modeMargin ? color.sky : color.borderStrong }]} />}
              </View>
              <T weight="monoRegular" size={8.5} tone="ghost" center maxFontSizeMultiplier={1.2}>{MARGIN_LABELS[i]}</T>
            </View>
          ))}
        </View>
      </Row>
      <Divider style={{ marginTop: 12, marginBottom: 10 }} />
      <Label weight="monoRegular" size={8.5} track={0.14}>
        {'Close games · '}<Label size={8.5} track={0.14} tone="text">{`${closeGamePct}%`}</Label>{' · 1 goal or a draw'}
      </Label>
    </Widget>
  )
}

/** Stands in for the panels a new league has not earned yet. */
function MoreStats() {
  const tiles: { icon: IconName; tint: string; turn: string }[] = [
    { icon: 'chart-no-axes-column', tint: color.sky, turn: '-6deg' },
    { icon: 'trending-up', tint: color.violetLight, turn: '0deg' },
    { icon: 'users', tint: color.muted, turn: '6deg' },
  ]
  return (
    <Row gap={16} style={s.more}>
      <Row gap={0}>
        {tiles.map((t, i) => (
          <View key={t.icon} style={[s.moreTile, i > 0 && { marginLeft: -8 }, { transform: [{ rotate: t.turn }] }]}><Icon name={t.icon} tint={t.tint} stroke={2.2} /></View>
        ))}
      </Row>
      <View style={{ flex: 1, gap: 4 }}>
        <T weight="heading" size={13} tone="text" style={{ letterSpacing: -0.26 }}>More stats on the way</T>
        <T size={12} tone="muted">They appear here as more games are played.</T>
      </View>
    </Row>
  )
}

const s = StyleSheet.create({
  prompt: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, paddingHorizontal: 16, paddingVertical: 18, boxShadow: cardShadow },
  stats: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', boxShadow: cardShadow },
  statsHead: { justifyContent: 'space-between', borderBottomWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingVertical: 10 },
  tile: { flex: 1, gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: alpha(color.bg, 60), paddingHorizontal: 12, paddingVertical: 10 },
  mates: { gap: 16, borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14 },
  table: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  tableHead: { borderBottomWidth: 1, borderColor: color.borderSoft, paddingHorizontal: 16, paddingVertical: 8 },
  last: { backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.borderSoft },
  ppg: { borderWidth: 1, borderColor: color.border, borderRadius: 3, paddingHorizontal: 7, paddingVertical: 2 },
  chart: { flex: 1, flexDirection: 'row', gap: 5 },
  bar: { minHeight: 2, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  more: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14 },
  moreTile: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
})
