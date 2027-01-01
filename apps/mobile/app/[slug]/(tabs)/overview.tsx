import { leagueNow } from '@/lib/dates'
import {
  computeInForm, computeMargins, computeQuarterlyTable, computeTeamAB, getLastResult, getQuarterStanding,
  MIN_FORM_GAMES, MIN_STATS_GAMES, type QuarterlyTableResult, type QuarterStanding,
} from '@/lib/sidebar-stats'
import { ordinalSuffix } from '@/lib/standings'
import type { Player, Week } from '@/lib/types'
import { getOverviewViewerCard } from '@/lib/utils'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, Button, cardShadow, color, H, Icon, type IconName, Label, Num, Panel, radius, Row, T } from '~/ui'
import { FormCircles } from '~/ui/FormDots'
import { Glow, Wash } from '~/ui/Glow'
import { JoinSheet } from '~/ui/JoinCard'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { matchPath } from '~/ui/MatchCard'
import { NextGameCard } from '~/ui/NextGameCard'
import { PlayerSheet } from '~/ui/PlayerSheet'
import { QuarterProgress, TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { AllTime, Divider, EmptyState, SplitBar, Widget } from '~/ui/Widget'

export default function Overview() {
  return <LeaguePage gap={13}>{(league) => <Body {...league} />}</LeaguePage>
}

function Body(view: LeagueView) {
  const { league, weeks, players, claim, tier, isAuthenticated, joinStatus, dayIndex } = view
  const [joining, setJoining] = useState(false)
  const linked = claim.playerName ? players.find((p) => p.name === claim.playerName) ?? null : null
  const card = getOverviewViewerCard({ isAuthenticated, tier, claimStatus: claim.status, hasLinkedPlayer: !!linked })
  const table = computeQuarterlyTable(weeks, leagueNow(), dayIndex, players.map((p) => p.name))
  const standing = getQuarterStanding(table.allEntries, linked?.name)

  return (
    <>
      {card === 'sign-in' && <Prompt title="Log in to see your stats" body="Win rate, form and your place." action="Log in" onPress={() => router.push('/sign-in')} />}
      {isAuthenticated && !view.role && (joinStatus === 'pending'
        ? <Prompt title="Your request is in" body="An admin needs to let you in." />
        : <Prompt title="Do you play here?" body={`Ask to join ${league.name}.`} action="Join" onPress={() => setJoining(true)} />)}
      <NextGameCard view={view} />
      {card === 'your-stats' && linked && <YourStats player={linked} standing={standing} quarterLabel={`Q${table.displayQ} ${table.displayYear}`} weeks={weeks} />}
      {card === 'link-profile' && (
        <Prompt title="Played here before?" body="Link your player to see your own stats." action="Find me" onPress={() => router.push('/account/players')} />
      )}
      <TableCard table={table} standing={standing} last={getLastResult(weeks)} slug={league.slug} />
      <InForm players={players} weeks={weeks} />
      <HeadToHead weeks={weeks} linked={linked} />
      <Margins weeks={weeks} />
      {!players.some((p) => p.played >= MIN_FORM_GAMES) && <MoreStats />}
      {!view.isAdmin && <Button kind="link" small title="Report this league" onPress={() => router.push({ pathname: '/contact', params: { report: league.slug } })} />}
      <JoinSheet view={view} visible={joining} onClose={() => setJoining(false)} />
    </>
  )
}

function Prompt({ title, body, action, onPress }: { title: string; body: string; action?: string; onPress?: () => void }) {
  return (
    <Row gap={14} style={s.prompt}>
      <View style={{ flex: 1, gap: 3 }}>
        <H>{title}</H>
        <T tone="muted">{body}</T>
      </View>
      {action && onPress && <Button small title={action} onPress={onPress} style={{ paddingHorizontal: 18 }} />}
    </Row>
  )
}

function YourStats({ player, standing, quarterLabel, weeks }: { player: Player; standing: QuarterStanding | null; quarterLabel: string; weeks: Week[] }) {
  const [open, setOpen] = useState(false)
  const tiles = [
    { value: String(Math.round(player.winRate)), unit: '%', label: 'Win rate' },
    { value: String(player.played), label: 'Played' },
    { value: (player.played > 0 ? player.points / player.played : 0).toFixed(1), label: 'Pts / game' },
  ]
  // Before the quarter's first game the table is the roster at zero: no place to show.
  const placed = standing && standing.entry.played > 0 ? standing : null
  const placeTone = placed?.position === 1 ? 'lime' : 'sky'
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityHint="Opens all your numbers" onPress={() => setOpen(true)} style={({ pressed }) => [s.stats, pressed && { borderColor: color.borderActive }]}>
        <Glow spots={[{ tint: color.sky, opacity: 0.16, x: '12%', y: '0%', r: '45%' }]} />
        <Row style={s.statsHead}>
          <Label accessibilityRole="header">Your stats</Label>
          <AllTime />
        </Row>
        <View style={{ padding: 16, gap: 14 }}>
          <Row gap={12} style={{ alignItems: 'flex-end' }}>
            <View style={{ flex: 1, gap: 7 }}>
              <H size={20} numberOfLines={1}>{player.name}</H>
              <Label>{`${player.mentality === 'goalkeeper' ? 'GK · ' : ''}${player.won}W · ${player.drew}D · ${player.lost}L`}</Label>
            </View>
            {placed && (
              <View style={{ alignItems: 'flex-end', gap: 4 }}>
                <Num size={32} tone={placeTone} style={{ lineHeight: 34 }}>{placed.position}<Num size={15} tone={placeTone}>{ordinalSuffix(placed.position)}</Num></Num>
                <Label>{`${quarterLabel}${placed.jointTop ? ' · Joint top' : ''}`}</Label>
              </View>
            )}
          </Row>
          <Row style={{ alignItems: 'stretch' }}>
            {tiles.map((t) => (
              <View key={t.label} accessible style={s.tile}>
                <Num size={20}>{t.value}{t.unit ? <Num size={12}>{t.unit}</Num> : null}</Num>
                <Label size={9.5} numberOfLines={1}>{t.label}</Label>
              </View>
            ))}
          </Row>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label>Recent form</Label>
            <FormCircles form={player.recentForm} />
          </Row>
        </View>
      </Pressable>
      {open && <PlayerSheet player={player} weeks={weeks} onClose={() => setOpen(false)} />}
    </>
  )
}

const RESULT = {
  teamA: { label: 'Team A won', tone: 'skyLight', wash: color.sky },
  teamB: { label: 'Team B won', tone: 'violetLight', wash: color.violet },
  draw: { label: 'Drawn', tone: 'text', wash: null },
  dnf: { label: 'Didn’t finish', tone: 'text', wash: null },
} as const

function LastResult({ week, slug }: { week: Week; slug: string }) {
  const kind = week.status === 'dnf' ? 'dnf' : week.winner
  if (!kind) return null
  const look = RESULT[kind]
  const margin = look.wash && week.goal_difference ? week.goal_difference : null
  return (
    <Pressable accessibilityRole="button" onPress={() => router.navigate(matchPath(slug, week))} style={s.last}>
      {look.wash && <Wash tint={look.wash} />}
      <View style={{ flex: 1, gap: 6 }}>
        <Label>{`Last result · Week ${week.week}`}</Label>
        <H size={18} tone={look.tone}>{look.label}</H>
      </View>
      {margin !== null && (
        <View style={{ alignItems: 'flex-end', gap: 3 }}>
          <Num size={27}>{`+${margin}`}</Num>
          <Label size={10}>{margin === 1 ? 'Goal' : 'Goals'}</Label>
        </View>
      )}
    </Pressable>
  )
}

function TableCard({ table, standing, last, slug }: { slug: string; table: QuarterlyTableResult; standing: QuarterStanding | null; last: Week | null }) {
  const rows = tableRows(table.entries, standing)
  return (
    <>
      <Panel title={last ? undefined : `Q${table.displayQ} table`}>
        {last && <LastResult week={last} slug={slug} />}
        {rows.length === 0 ? <EmptyState message="No games played yet." /> : (
          <>
            <TableHead />
            <TableRows rows={rows} highlight={standing?.entry.name ?? null} />
            {(table.gamesLeft > 0 || table.isHoldover) && <QuarterProgress gamesLeft={table.gamesLeft} gamesTotal={table.gamesTotal} />}
          </>
        )}
      </Panel>
      {table.lastChampion && table.lastQ !== null && table.lastYear !== null && (
        <Row gap={12} style={s.champion}>
          <Glow spots={[{ tint: color.lime, opacity: 0.1, x: '0%', y: '0%', r: '60%' }]} />
          <View style={{ flex: 1, gap: 5 }}>
            <Label tone="lime">{`Q${table.lastQ} ${table.lastYear} champion`}</Label>
            <H size={18} numberOfLines={1}>{table.lastChampion}</H>
          </View>
          {table.lastChampionPoints != null && <Label>{`${table.lastChampionPoints} pts`}</Label>}
          <Icon name="trophy" size={22} tint={color.lime} stroke={1.8} />
        </Row>
      )}
    </>
  )
}

function InForm({ players, weeks }: { players: Player[]; weeks: Week[] }) {
  const list = computeInForm(players, weeks)
  if (list.length === 0) return null
  return (
    <Panel title="Most in form" right="Last 5 games">
      {list.map((p, i) => (
        <Row key={p.name} gap={12} style={[s.formRow, i > 0 && { borderTopWidth: 1, borderColor: color.borderSoft }]}>
          <View style={{ flex: 1, gap: 7 }}>
            <H header={false} numberOfLines={1}>{p.name}</H>
            <FormCircles form={p.recentForm} size={16} />
          </View>
          <View style={{ alignItems: 'flex-end', gap: 4 }}>
            <Num size={22} tone={i ? 'text' : 'lime'}>{p.ppg.toFixed(1)}</Num>
            <Label size={9.5}>Pts / game</Label>
          </View>
        </Row>
      ))}
    </Panel>
  )
}

function HeadToHead({ weeks, linked }: { weeks: Week[]; linked: Player | null }) {
  const { teamAWins, draws, teamBWins, total } = computeTeamAB(weeks)
  if (total < MIN_STATS_GAMES) return null
  return (
    <Widget title="Head to head" right={<AllTime />} bodyStyle={{ gap: 11 }}>
      <Row style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 4 }}><Num size={27} tone="skyLight">{teamAWins}</Num><Label tone="skyLight">Team A</Label></View>
        <View style={{ alignItems: 'center', gap: 4 }}><Num size={18} tone="muted">{draws}</Num><Label>Drawn</Label></View>
        <View style={{ flex: 1, gap: 4, alignItems: 'flex-end' }}><Num size={27} tone="violetLight">{teamBWins}</Num><Label tone="violetLight">Team B</Label></View>
      </Row>
      <SplitBar parts={[{ value: teamAWins, tint: color.sky }, { value: draws, tint: color.draw }, { value: teamBWins, tint: color.violet }]} />
      {linked && <T tone="muted">{`You have played ${linked.timesTeamA} for Team A and ${linked.timesTeamB} for Team B.`}</T>}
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
    <Widget title="Winning margins" right={<AllTime />}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
        <View style={{ gap: 5 }}>
          <Num size={32}>{avgWinMargin === null ? '-' : avgWinMargin.toFixed(1)}</Num>
          <Label>Goals in an average win</Label>
        </View>
        {biggestWin !== null && (
          <View style={{ alignItems: 'flex-end', gap: 5 }}>
            <Num size={20} tone="lime">{`+${biggestWin}`}</Num>
            <Label>Biggest</Label>
          </View>
        )}
      </Row>
      <View accessible accessibilityLabel={`Winning margins: ${spoken}`} style={s.chart}>
        {buckets.map((n, i) => (
          <View key={i} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 64, justifyContent: 'flex-end' }}>
              {n > 0 && <View style={[s.bar, { height: `${(n / most) * 100}%`, backgroundColor: i === 0 ? color.borderActive : i === modeMargin ? color.sky : color.borderStrong }]} />}
            </View>
            <T weight="mono" size={10} tone="muted" center maxFontSizeMultiplier={1.2}>{MARGIN_LABELS[i]}</T>
          </View>
        ))}
      </View>
      <Divider style={{ marginTop: 14, marginBottom: 12 }} />
      <T tone="muted"><T weight="medium" tone="text">{`${closeGamePct}%`}</T>{' of games were drawn or won by 1 goal.'}</T>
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
      <View style={{ flex: 1, gap: 3 }}>
        <H>More stats on the way</H>
        <T tone="muted">They appear as you play more games.</T>
      </View>
    </Row>
  )
}

const s = StyleSheet.create({
  prompt: { minHeight: 77, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, paddingHorizontal: 16, paddingVertical: 14 },
  stats: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', boxShadow: cardShadow },
  statsHead: { justifyContent: 'space-between', borderBottomWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingVertical: 9 },
  tile: { flex: 1, gap: 6, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: alpha(color.bg, 60), paddingHorizontal: 12, paddingVertical: 10 },
  last: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 71, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: color.border },
  champion: { overflow: 'hidden', borderWidth: 1, borderColor: alpha(color.lime, 30), borderRadius: radius.card, backgroundColor: color.surface, paddingHorizontal: 16, paddingVertical: 14 },
  formRow: { minHeight: 67, paddingHorizontal: 16, paddingVertical: 10 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  bar: { minHeight: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  more: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14 },
  moreTile: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
})
