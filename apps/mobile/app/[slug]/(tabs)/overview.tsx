import { leagueNow } from '@/lib/dates'
import {
  computeInForm, computeMargins, computeQuarterlyTable, computeTeamAB, getLastResult, getQuarterStanding,
  MIN_FORM_GAMES, MIN_STATS_GAMES, type QuarterlyTableResult, type QuarterStanding,
} from '@/lib/sidebar-stats'
import { ordinalSuffix } from '@/lib/standings'
import type { Player, Week } from '@/lib/types'
import { getOverviewViewerCard } from '@/lib/utils'
import { router, type Href } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { isToday } from '~/lib/when'
import { alpha, Button, color, H, Icon, type IconName, Label, Num, Panel, radius, Row, T } from '~/ui'
import { FormLetters } from '~/ui/FormDots'
import { Wash } from '~/ui/Glow'
import { JoinSheet } from '~/ui/JoinCard'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { matchMeta, matchPath } from '~/ui/MatchCard'
import { FullTimeCard, NextGameCard, NextGameLine } from '~/ui/NextGameCard'
import { QuarterProgress, TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { AllTime, Divider, EmptyState, SplitBar, Widget } from '~/ui/Widget'

export default function Overview() {
  return <LeaguePage gap={12}>{(league) => <Body {...league} />}</LeaguePage>
}

function Body(view: LeagueView) {
  const { league, weeks, players, claim, tier, isAuthenticated, joinStatus, dayIndex } = view
  const [joining, setJoining] = useState(false)
  const linked = claim.playerName ? players.find((p) => p.name === claim.playerName) ?? null : null
  const card = getOverviewViewerCard({ isAuthenticated, tier, claimStatus: claim.status, hasLinkedPlayer: !!linked })
  const table = computeQuarterlyTable(weeks, leagueNow(), dayIndex, players.map((p) => p.name))
  const standing = getQuarterStanding(table.allEntries, linked?.name)
  // On the day of a game its result leads, with the next game on a line beneath.
  const last = getLastResult(weeks)
  const today = !!last && isToday(last.date)

  return (
    <>
      {card === 'sign-in' && <Prompt title="Log in to see your stats" body="Win rate, form and your place." action="Log in" onPress={() => router.push('/sign-in')} />}
      {isAuthenticated && !view.role && (joinStatus === 'pending'
        ? <Prompt title="Your request is in" body="An admin needs to let you in." />
        : <Prompt title="Do you play here?" body={`Ask to join ${league.name}.`} action="Join" onPress={() => setJoining(true)} />)}
      {today ? <><FullTimeCard view={view} week={last} /><NextGameLine isAdmin={view.isAdmin} /></> : <NextGameCard view={view} />}
      {card === 'your-stats' && linked && <YourStats player={linked} standing={standing} quarterLabel={`Q${table.displayQ} ${table.displayYear}`} slug={league.slug} />}
      {card === 'link-profile' && (
        <Prompt title="Played here before?" body="Link your player to see your own stats." action="Find me" onPress={() => router.push('/account')} />
      )}
      <TableCard table={table} standing={standing} last={today ? null : last} slug={league.slug} />
      <InForm players={players} weeks={weeks} />
      <HeadToHead weeks={weeks} />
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

function YourStats({ player, standing, quarterLabel, slug }: { player: Player; standing: QuarterStanding | null; quarterLabel: string; slug: string }) {
  const numbers = [
    { value: String(Math.round(player.winRate)), unit: '%', label: 'Win rate' },
    { value: String(player.played), label: 'Played' },
    { value: (player.played > 0 ? player.points / player.played : 0).toFixed(1), label: 'Pts / game' },
  ]
  // Before the quarter's first game the table is the roster at zero: no place to show.
  const placed = standing && standing.entry.played > 0 ? standing : null
  return (
    <Pressable accessibilityRole="button" accessibilityHint="Opens all your numbers" style={({ pressed }) => pressed && { opacity: 0.8 }}
      onPress={() => router.push(`/${slug}/players/${player.playerId}?from=overview` as Href, { withAnchor: true })}>
      <Widget title="Your stats" right={<AllTime />}>
        <Row gap={12} style={{ alignItems: 'flex-end' }}>
          <View style={{ flex: 1, gap: 7 }}>
            <H size={18} numberOfLines={1}>{player.name}</H>
            <Label size={10}>{`${player.mentality === 'goalkeeper' ? 'GK · ' : ''}${player.won}W · ${player.drew}D · ${player.lost}L`}</Label>
          </View>
          {placed && (
            <View style={{ alignItems: 'flex-end', gap: 4 }}>
              <Num size={30} tone="sky" style={{ lineHeight: 32 }}>{placed.position}<Num size={15} tone="sky">{ordinalSuffix(placed.position)}</Num></Num>
              <Label size={10}>{`${quarterLabel}${placed.jointTop ? ' · Joint top' : ''}`}</Label>
            </View>
          )}
        </Row>
        <Divider style={{ marginVertical: 14 }} />
        <Row gap={6} style={{ alignItems: 'flex-end' }}>
          {numbers.map((n) => (
            <View key={n.label} accessible style={{ flex: 1, gap: 6 }}>
              <Num size={20}>{n.value}{n.unit ? <Num size={12}>{n.unit}</Num> : null}</Num>
              <Label size={9} track={0.08} numberOfLines={1} maxFontSizeMultiplier={1.2}>{n.label}</Label>
            </View>
          ))}
          <View style={{ alignItems: 'flex-end', gap: 9 }}>
            <FormLetters form={player.recentForm} size={13} />
            <Label size={9} track={0.08} numberOfLines={1} maxFontSizeMultiplier={1.2}>Recent form</Label>
          </View>
        </Row>
      </Widget>
    </Pressable>
  )
}

const RESULT = {
  teamA: { label: 'Team A won', tone: 'skyLight', wash: color.sky },
  teamB: { label: 'Team B won', tone: 'violetLight', wash: color.violet },
  draw: { label: 'Honours even', tone: 'text', wash: null },
  dnf: { label: 'Didn’t finish', tone: 'text', wash: null },
} as const

function LastResult({ week, slug }: { week: Week; slug: string }) {
  const kind = week.status === 'dnf' ? 'dnf' : week.winner
  if (!kind) return null
  const look = RESULT[kind]
  const margin = look.wash && week.goal_difference ? week.goal_difference : null
  return (
    <Pressable accessibilityRole="button" onPress={() => router.navigate(matchPath(slug, week), { withAnchor: true })} style={s.last}>
      {look.wash && <Wash tint={look.wash} />}
      <View style={{ flex: 1, gap: 6 }}>
        <Label size={10}>{`Last result · Week ${week.week}`}</Label>
        <H size={18} tone={look.tone}>{look.label}</H>
        <Label size={10}>{matchMeta(week)}</Label>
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
    <Panel>
      {last && <LastResult week={last} slug={slug} />}
      <TableHead band title={`League table · Q${table.displayQ}`} />
      {rows.length === 0 ? <EmptyState message="No games played yet." /> : (
        <>
          <TableRows rows={rows} me={standing?.entry.name ?? null} />
          {(table.gamesLeft > 0 || table.isHoldover) && <QuarterProgress gamesLeft={table.gamesLeft} gamesTotal={table.gamesTotal} />}
        </>
      )}
      {table.lastChampion && table.lastQ !== null && table.lastYear !== null && (
        <Row gap={10} style={s.champion}>
          <View style={{ flex: 1, gap: 3 }}>
            <Label size={10} tone="lime">{`Q${table.lastQ} ${table.lastYear} champion`}</Label>
            <Row gap={7} style={{ alignItems: 'baseline' }}>
              <H header={false} size={15.5} numberOfLines={1} style={{ flexShrink: 1 }}>{table.lastChampion}</H>
              {table.lastChampionPoints != null && <Label size={10}>{`${table.lastChampionPoints} pts`}</Label>}
            </Row>
          </View>
          <Icon name="trophy" size={19} tint={color.lime} stroke={1.8} />
        </Row>
      )}
    </Panel>
  )
}

function InForm({ players, weeks }: { players: Player[]; weeks: Week[] }) {
  const [first, ...rest] = computeInForm(players, weeks)
  if (!first) return null
  return (
    <Widget title="Most in form" right="Last 5 games">
      <Row gap={12} style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 7 }}>
          <H header={false} size={18} numberOfLines={1}>{first.name}</H>
          <FormLetters form={first.recentForm} size={13} />
        </View>
        <View style={{ alignItems: 'flex-end', gap: 4 }}>
          <Num size={24} tone="sky">{first.ppg.toFixed(1)}</Num>
          <Label size={10}>Pts / game</Label>
        </View>
      </Row>
      {rest.length > 0 && (
        <View style={s.chasing}>
          {rest.map((p, i) => (
            <Row key={p.name} gap={10} style={{ minHeight: 36 }}>
              <T weight="mono" size={11} tone="ghost" style={{ width: 12 }}>{i + 2}</T>
              <T weight="bodyMedium" size={14.5} tone="text3" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
              <FormLetters form={p.recentForm} />
              <View style={s.ppg}><Num size={12}>{p.ppg.toFixed(1)}</Num></View>
            </Row>
          ))}
        </View>
      )}
    </Widget>
  )
}

function HeadToHead({ weeks }: { weeks: Week[] }) {
  const { teamAWins, draws, teamBWins, total } = computeTeamAB(weeks)
  if (total < MIN_STATS_GAMES) return null
  return (
    <Widget title="Head to head" right={<AllTime />} bodyStyle={{ gap: 11 }}>
      <Row accessible accessibilityLabel={`Team A ${teamAWins} wins, ${draws} drawn, Team B ${teamBWins} wins`}>
        <Label tone="skyLight" style={{ flex: 1 }}>Team A</Label>
        <Row gap={9} style={{ alignItems: 'baseline' }}>
          <Num size={22} tone="skyLight">{teamAWins}</Num>
          <Label tone="faint">{`${draws}D`}</Label>
          <Num size={22} tone="violetLight">{teamBWins}</Num>
        </Row>
        <Label tone="violetLight" style={{ flex: 1, textAlign: 'right' }}>Team B</Label>
      </Row>
      <SplitBar parts={[{ value: teamAWins, tint: color.sky }, { value: draws, tint: color.borderStrong }, { value: teamBWins, tint: color.violet }]} />
    </Widget>
  )
}

const MARGIN_LABELS = ['D', '1', '2', '3', '4', '5', '6', '7+']

function Margins({ weeks }: { weeks: Week[] }) {
  const { avgWinMargin, biggestWin, buckets, modeMargin, closeGamePct, counted } = computeMargins(weeks)
  if (counted === 0 || weeks.filter((w) => w.status === 'played').length < MIN_STATS_GAMES) return null
  const most = Math.max(...buckets)
  const shown = buckets.slice(0, Math.max(6, buckets.findLastIndex((n) => n > 0) + 1))
  const spoken = buckets.map((n, i) => `${i === 0 ? 'draws' : `${MARGIN_LABELS[i]} goals`} ${n}`).join(', ')
  return (
    <Widget title="Winning margins" right={<AllTime />}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: 16 }}>
        <View style={{ gap: 5 }}>
          <Num size={34}>{avgWinMargin === null ? '-' : avgWinMargin.toFixed(1)}</Num>
          <Label size={10}>Avg goals per win</Label>
        </View>
        {biggestWin !== null && (
          <View style={{ alignItems: 'flex-end', gap: 5 }}>
            <Num size={20} tone="lime">{`+${biggestWin}`}</Num>
            <Label size={10}>Biggest</Label>
          </View>
        )}
      </Row>
      <View accessible accessibilityLabel={`Winning margins: ${spoken}`} style={s.chart}>
        {shown.map((n, i) => (
          <View key={i} style={{ flex: 1, gap: 6 }}>
            <View style={{ height: 64, justifyContent: 'flex-end' }}>
              {n > 0 && <View style={[s.bar, { height: `${(n / most) * 100}%`, backgroundColor: i === modeMargin ? color.sky : '#22405f' }]} />}
            </View>
            <T weight="mono" size={10} tone="muted" center maxFontSizeMultiplier={1.2}>{MARGIN_LABELS[i]}</T>
          </View>
        ))}
      </View>
      <Divider style={{ marginTop: 14, marginBottom: 12 }} />
      <Label size={10} tone="faint">{'Close games · '}<Label size={10} tone="text">{`${closeGamePct}%`}</Label>{' · 1 goal or a draw'}</Label>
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
  last: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 71, paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: color.border },
  champion: { marginHorizontal: 16, marginBottom: 16, borderWidth: 1, borderColor: alpha(color.lime, 30), borderRadius: 8, backgroundColor: alpha(color.lime, 7), paddingHorizontal: 12, paddingVertical: 10 },
  chasing: { marginTop: 13, marginBottom: -6, paddingTop: 6, borderTopWidth: 1, borderColor: color.borderSoft },
  ppg: { minWidth: 36, alignItems: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.badge, paddingHorizontal: 6, paddingVertical: 4 },
  chart: { flexDirection: 'row', alignItems: 'flex-end', gap: 5 },
  bar: { minHeight: 2, borderTopLeftRadius: 3, borderTopRightRadius: 3 },
  more: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14 },
  moreTile: { width: 36, height: 36, borderRadius: 8, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
})
