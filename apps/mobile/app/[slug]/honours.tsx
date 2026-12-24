// Mirrors components/HonoursSection.tsx.
import { leagueNow } from '@/lib/dates'
import { buildQuarterShareText, buildTableShareText, tableShareKey, withShareLink } from '@/lib/shareText'
import {
  computeAllQuarters, computeQuarterlyTable, getQuarterStanding, MIN_CROWNED_QUARTERS, MIN_QUARTER_GAMES, seasonTablesFrom, tableFor,
  type AnnualSummary, type HonoursYear, type QuarterlyEntry, type QuarterlyTableResult, type QuarterSummary,
} from '@/lib/sidebar-stats'
import { compareStandings } from '@/lib/standings'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useRef, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { Button, cardShadow, color, Label, radius, Row, type ScrollHandle, T } from '~/ui'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { QuarterProgress, TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { send } from '~/ui/share'
import { SignInPrompt } from '~/ui/SignInPrompt'
import { Badge } from '~/ui/Widget'

const PAGE_SIZE = 10

/** A season card shows one quarter, or the whole year. */
type SeasonView = 1 | 2 | 3 | 4 | 'year'
const VIEWS: SeasonView[] = [1, 2, 3, 4, 'year']

export default function Seasons() {
  const scroll = useRef<ScrollHandle>(null)
  return (
    <LeagueScreen claimBanner scrollRef={scroll}>
      {(view) => (view.tier === 'public' ? <SignInPrompt tab="Seasons" signedIn={view.isAuthenticated} /> : <Body league={view} onJump={(y) => scroll.current?.scrollTo({ y, animated: true })} />)}
    </LeagueScreen>
  )
}

/** The live quarter, or the last finished one until the live one has a game. */
function firstView(years: HonoursYear[], live: QuarterlyTableResult): Record<number, SeasonView | null> {
  const quarters = years.flatMap((y) => y.quarters)
  const current = quarters.find((q) => q.status === 'in_progress')
  const started = current && tableFor(live, current.year, current.q)?.allEntries.some((e) => e.played > 0)
  const latest = quarters.filter((q) => q.status === 'completed').sort((a, b) => b.year - a.year || b.q - a.q)[0]
  const open = started ? current : latest ?? current
  return open ? { [open.year]: open.q as SeasonView } : {}
}

function Body({ league, onJump }: { league: LeagueView; onJump: (y: number) => void }) {
  const { weeks, dayIndex } = league
  const now = leagueNow()
  const years = computeAllQuarters(weeks, now, dayIndex)
  const live = computeQuarterlyTable(weeks, now, dayIndex)
  const [views, setViews] = useState(() => firstView(years, live))

  // A champion card on Results opens its own table: '2025-4' for a quarter, '2025' for the year.
  const { open } = useLocalSearchParams<{ open?: string }>()
  const jumpTo = useRef<number | null>(null)
  useEffect(() => {
    if (!open) return
    const [year, q] = open.split('-').map(Number)
    setViews((old) => ({ ...old, [year]: (q as SeasonView) || 'year' }))
    jumpTo.current = year
  }, [open])

  if (years.length === 0) return <T size={13} tone="faint" center style={{ paddingVertical: 64 }}>No quarters to display yet.</T>
  return years.map((season) => (
    <View key={season.year} onLayout={(e) => {
      if (jumpTo.current !== season.year) return
      jumpTo.current = null
      onJump(Math.max(0, e.nativeEvent.layout.y - 12))
    }}>
      <SeasonCard season={season} live={live} league={league} view={views[season.year] ?? null}
        onView={(view) => setViews((old) => ({ ...old, [season.year]: view }))} />
    </View>
  ))
}

function subtitleOf({ weekRange, dateRange }: QuarterSummary): string {
  const [fromDay, fromMonth] = dateRange.from.split(' ')
  const [toDay, toMonth] = dateRange.to.split(' ')
  if (!weekRange) return fromMonth === toMonth ? fromMonth : `${fromMonth} – ${toMonth}`
  const label = weekRange.from === weekRange.to ? `Week ${weekRange.from}` : `Weeks ${weekRange.from}–${weekRange.to}`
  return `${label} · ${fromDay} ${fromMonth} – ${toDay} ${toMonth}`
}

function SeasonCard({ season, live, league, view, onView }: {
  season: HonoursYear; live: QuarterlyTableResult; league: LeagueView; view: SeasonView | null; onView: (view: SeasonView | null) => void
}) {
  const { year, annual, quarters } = season
  const me = league.claim.playerName
  const quarter = quarters.find((q) => q.q === view)
  // Undefined while the open table has no games to share.
  const table = view ? seasonTablesFrom([season], live).find((t) => t.q === (view === 'year' ? null : view)) : undefined
  const heading = view === 'year'
    ? { title: annual.status === 'in_progress' ? 'Full year so far' : 'Full year', subtitle: `${year} · ${annual.gamesPlayed} ${annual.gamesPlayed === 1 ? 'game' : 'games'} played`, status: annual.status }
    : quarter && { title: `${quarter.seasonName} quarter`, subtitle: subtitleOf(quarter), status: quarter.status }

  function share() {
    if (!table) return
    const text = quarter?.champion
      ? buildQuarterShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, quarter })
      : buildTableShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, table })
    send(withShareLink(text, league.share.tableUrls[tableShareKey(table)]))
  }

  return (
    <View style={[s.card, heading && { borderColor: color.borderActive, boxShadow: cardShadow }]}>
      <View style={{ padding: 14, gap: 10 }}>
        <Row style={{ justifyContent: 'space-between' }}>
          <T accessibilityRole="header" weight="heading" size={17} tone="text" style={{ letterSpacing: -0.34 }}>{`${year} Season`}</T>
          <Label>{`${season.completedCount} of 4 complete`}</Label>
        </Row>
        <Row gap={5} style={{ alignItems: 'stretch' }}>
          {VIEWS.map((v) => (
            <Row key={v} gap={5} style={{ flex: 1, alignItems: 'stretch' }}>
              {v === 'year' && <View style={{ width: 1, marginVertical: 8, backgroundColor: color.borderStrong }} />}
              <SeasonTab view={v} year={year} tab={v === 'year' ? annualTab(annual) : quarterTab(v, season, tableFor(live, year, v))}
                selected={view === v} onPress={() => onView(view === v ? null : v)} />
            </Row>
          ))}
        </Row>
      </View>

      {heading && (
        <>
          <Row gap={12} style={s.heading}>
            <View style={{ flex: 1, gap: 3 }}>
              <T weight="heading" size={14} tone="text">{heading.title}</T>
              <Label weight="monoRegular" track={0.12} numberOfLines={1}>{heading.subtitle}</Label>
            </View>
            {heading.status === 'completed' ? <Badge>Completed</Badge> : <Badge kind="sky" dot>In progress</Badge>}
          </Row>
          {/* Keyed so See All never carries over to another table. */}
          <View key={String(view)}>
            {view === 'year' && <Annual annual={annual} me={me} />}
            {quarter?.status === 'in_progress' && <LiveQuarter table={tableFor(live, year, quarter.q)} me={me} />}
            {quarter?.status === 'completed' && <Completed quarter={quarter} />}
          </View>
          {table && (
            <View style={s.share}>
              <Button kind={table.champion ? 'primary' : 'outline'} title={table.champion ? 'Share the glory' : 'Share this table'} onPress={share} />
            </View>
          )}
        </>
      )}
    </View>
  )
}

// ── Tabs ─────────────────────────────────────────────────────────────────────

interface Tab {
  /** The champion, or the leader while live. */
  name?: string | null
  /** Shown instead of a name, and how it is read out. */
  note: { text: string; spoken: string }
  live?: boolean
  disabled?: boolean
}

const NOTES = {
  live: { text: 'Live', spoken: 'live' },
  upcoming: { text: 'To come', spoken: 'to come' },
  noData: { text: 'N/A', spoken: 'no data' },
  unfinished: { text: 'DNF', spoken: 'did not finish' },
}

/** Null while nobody has played or the top two are level on every count. */
function leaderOf([first, second]: QuarterlyEntry[]): string | null {
  if (!first || first.played === 0) return null
  return second && compareStandings(first, second) === 0 ? null : first.name
}

function quarterTab(q: number, { quarters, annual }: HonoursYear, live: QuarterlyTableResult | null): Tab {
  const quarter = quarters.find((x) => x.q === q)
  if (quarter?.status === 'in_progress') return { name: leaderOf(live?.allEntries ?? []), note: NOTES.live, live: true }
  if (quarter?.status === 'upcoming') return { note: NOTES.upcoming, disabled: true }
  return { name: quarter?.champion, note: annual.unfinishedQuarters.includes(q) ? NOTES.unfinished : NOTES.noData, disabled: !quarter }
}

function annualTab(annual: AnnualSummary): Tab {
  if (annual.status === 'in_progress') return { name: leaderOf(annual.entries), note: NOTES.live, live: true }
  return { name: annual.champion, note: annual.gamesPlayed > 0 ? NOTES.unfinished : NOTES.noData }
}

function SeasonTab({ view, year, tab: { name, note, live, disabled }, selected, onPress }: { view: SeasonView; year: number; tab: Tab; selected: boolean; onPress: () => void }) {
  const tint = selected ? color.skyInk : disabled ? color.ghost : live ? color.skyLight : name ? color.lime : color.faint
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${view === 'year' ? `Full year ${year}` : `Q${view} ${year}`}, ${name ? `${name} ${live ? 'leads' : 'won'}` : note.spoken}`}
      accessibilityState={{ selected, disabled }}
      disabled={disabled}
      onPress={onPress}
      style={[s.tab, selected && { borderColor: color.sky, backgroundColor: color.sky }, disabled && { borderStyle: 'dashed', borderColor: color.border, backgroundColor: 'transparent' }]}
    >
      <T weight="mono" size={13} maxFontSizeMultiplier={1.2} style={{ color: selected ? color.skyInk : disabled ? color.ghost : color.text }}>{view === 'year' ? 'Year' : `Q${view}`}</T>
      <Row gap={4} style={{ maxWidth: '100%' }}>
        {live && <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: selected ? color.skyInk : color.sky }} />}
        <T weight="bodyMedium" size={11} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ color: tint, flexShrink: 1 }}>{name ? name.split(' ')[0] : note.text}</T>
      </Row>
    </Pressable>
  )
}

// ── Tables ───────────────────────────────────────────────────────────────────

function Table({ entries, me, crowned, children }: {
  entries: QuarterlyEntry[]
  /** Marks the viewer's row while the table is still being played for. */
  me?: string | null
  /** Marks the champion's row once it is final. */
  crowned?: boolean
  children?: React.ReactNode
}) {
  const [all, setAll] = useState(false)
  const shown = all ? entries : entries.slice(0, PAGE_SIZE)
  return (
    <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
      <Row style={s.columns}><TableHead title="Player" /></Row>
      <TableRows rows={tableRows(shown, me ? getQuarterStanding(entries, me) : null)} highlight={crowned ? entries[0]?.name ?? null : me ?? null} tag={!crowned} />
      {entries.length > PAGE_SIZE && (
        <Pressable accessibilityRole="button" hitSlop={8} onPress={() => setAll(!all)} style={s.seeAll}>
          <Label size={9.5} track={0.12} tone="muted">{all ? 'See Less' : `See All (${entries.length})`}</Label>
        </Pressable>
      )}
      {children}
    </View>
  )
}

function Aside({ tint, children }: { tint: string; children: string }) {
  return (
    <Row gap={12} style={{ paddingHorizontal: 16, paddingVertical: 10 }}>
      <View style={{ width: 3, height: 26, borderRadius: 2, opacity: 0.5, backgroundColor: tint }} />
      <T size={12} tone="faint" style={{ flex: 1, lineHeight: 18 }}>{children}</T>
    </Row>
  )
}

const NoChampion = ({ children }: { children: string }) => (
  <View style={{ borderBottomWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong }}><Aside tint={color.faint}>{children}</Aside></View>
)

function Completed({ quarter }: { quarter: QuarterSummary }) {
  return (
    <>
      {quarter.belowMinimum && (
        <NoChampion>{`${quarter.gamesPlayed === 1 ? 'Only 1 game' : `Only ${quarter.gamesPlayed ?? 0} games`} played. A quarter needs ${MIN_QUARTER_GAMES} to crown a champion and hand out awards.`}</NoChampion>
      )}
      {!!quarter.awards?.length && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ borderBottomWidth: 1, borderColor: color.border }} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingVertical: 12 }}>
          {quarter.awards.map((a) => (
            <View key={a.key} style={s.award}>
              <Label size={8.5} track={0.16} tone="violet">{a.nickname}</Label>
              <T weight="bold" size={12} tone="text">{a.player}</T>
              <Label weight="monoRegular" track={0.08}>{a.stat}</Label>
            </View>
          ))}
        </ScrollView>
      )}
      <Table entries={quarter.entries ?? []} crowned={!quarter.belowMinimum} />
    </>
  )
}

function LiveQuarter({ table, me }: { table: QuarterlyTableResult | null; me: string | null }) {
  if (!table || table.allEntries.length === 0) return <Aside tint={color.sky}>The live table will appear here once the first game is played</Aside>
  return <Table entries={table.allEntries} me={me}>{table.gamesLeft > 0 && <QuarterProgress gamesLeft={table.gamesLeft} gamesTotal={table.gamesTotal} />}</Table>
}

function Annual({ annual, me }: { annual: AnnualSummary; me: string | null }) {
  const { entries, gamesLeft, gamesPlayed, quarterChampions } = annual
  if (entries.length === 0) return <Aside tint={color.sky}>The annual table will appear here once the first game is played</Aside>
  if (annual.status !== 'completed') {
    return <Table entries={entries} me={me}>{gamesLeft > 0 && <QuarterProgress gamesLeft={gamesLeft} gamesTotal={gamesPlayed + gamesLeft} />}</Table>
  }
  const crowned = quarterChampions.length
  return (
    <>
      {!annual.champion && (
        <NoChampion>
          {crowned >= MIN_CROWNED_QUARTERS
            ? 'A week is still missing its result. The champion is crowned once every week has one.'
            : `${crowned === 0 ? 'No quarter' : `Only ${crowned} quarter`} had a champion. A year needs ${MIN_CROWNED_QUARTERS} quarters with at least ${MIN_QUARTER_GAMES} games each to crown one.`}
        </NoChampion>
      )}
      <Table entries={entries} crowned={!!annual.champion} />
    </>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', marginBottom: 6 },
  heading: { borderBottomWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingBottom: 14 },
  share: { borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingVertical: 14 },
  tab: { flex: 1, minHeight: 58, alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: color.borderStrong, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 3, paddingVertical: 8 },
  columns: { paddingBottom: 8, marginBottom: 4, borderBottomWidth: 1, borderColor: color.borderSoft },
  seeAll: { alignSelf: 'center', minHeight: 28, justifyContent: 'center', marginTop: 12, paddingHorizontal: 12, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control },
  award: { minWidth: 124, gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 12, paddingVertical: 10 },
})
