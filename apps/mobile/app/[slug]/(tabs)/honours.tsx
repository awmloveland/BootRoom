// A card per season: its quarters and full year as tiles, and the open one's table (components/HonoursSection.tsx on the website).
import { leagueNow } from '@/lib/dates'
import { buildQuarterShareText, buildTableShareText, tableShareKey, withShareLink } from '@/lib/shareText'
import {
  computeAllQuarters, computeQuarterlyTable, getQuarterStanding, MIN_CROWNED_QUARTERS, MIN_QUARTER_GAMES, seasonTablesFrom, tableFor,
  type AnnualSummary, type HonoursYear, type QuarterlyEntry, type QuarterlyTableResult, type QuarterSummary, type SeasonTable,
} from '@/lib/sidebar-stats'
import { compareStandings } from '@/lib/standings'
import { useLocalSearchParams } from 'expo-router'
import { Fragment, useEffect, useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { longDate } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import { Button, cardShadow, color, H, Label, radius, Row, ShareButton, T } from '~/ui'
import { Medals } from '~/ui/Celebration'
import { HonoursTabs } from '~/ui/HonoursTabs'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import type { ScrollHandle } from '~/ui/Page'
import { QuarterProgress, TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { send } from '~/ui/share'
import { SignInPrompt } from '~/ui/SignInPrompt'
import { Badge, EmptyState } from '~/ui/Widget'

const PAGE_SIZE = 10

/** One quarter, or the whole year. */
type SeasonView = 1 | 2 | 3 | 4 | 'year'
const VIEWS: SeasonView[] = [1, 2, 3, 4, 'year']
/** The open tile of each year. Null or missing keeps its card to the tiles. */
type OpenViews = Record<number, SeasonView | null>

export default function Seasons() {
  const scroll = useRef<ScrollHandle>(null)
  return (
    <LeaguePage title="Seasons" tabs={<HonoursTabs value="honours" />} scrollRef={scroll}>
      {(view) => (view.tier === 'public' ? <SignInPrompt tab="Seasons" signedIn={view.isAuthenticated} /> : <Body league={view} scroll={scroll} />)}
    </LeaguePage>
  )
}

/** The live quarter, or the last finished one until the live one has a game. */
function firstOpen(years: HonoursYear[], live: QuarterlyTableResult): OpenViews {
  const quarters = years.flatMap((y) => y.quarters)
  const now = quarters.find((q) => q.status === 'in_progress')
  const started = now && tableFor(live, now.year, now.q)?.allEntries.some((e) => e.played > 0)
  const latest = quarters.filter((q) => q.status === 'completed').sort((a, b) => b.year - a.year || b.q - a.q)[0]
  const open = started ? now : latest ?? now
  return open ? { [open.year]: open.q as SeasonView } : {}
}

function Body({ league, scroll }: { league: LeagueView; scroll: React.RefObject<ScrollHandle | null> }) {
  const { weeks, dayIndex } = league
  const now = leagueNow()
  const years = computeAllQuarters(weeks, now, dayIndex)
  const live = computeQuarterlyTable(weeks, now, dayIndex)
  const game = useNextGame()
  const [views, setViews] = useState<OpenViews>({})
  const [jump, setJump] = useState<number | null>(null)
  const open = { ...firstOpen(years, live), ...views }

  // A champion card on Results opens its own table: '2025-4' for a quarter, '2025' for the year.
  const { open: linked } = useLocalSearchParams<{ open?: string }>()
  useEffect(() => {
    if (!linked) return
    const [year, q] = linked.split('-').map(Number)
    setViews((v) => ({ ...v, [year]: (q as SeasonView) || 'year' }))
    setJump(year)
  }, [linked])

  if (!weeks.some((w) => w.status === 'played')) return <T tone="muted" center style={{ paddingVertical: 48 }}>Tables start with your first game.</T>
  return (
    <>
      {years.map((season) => (
        season.annual.gamesPlayed === 0 && season.annual.status === 'in_progress' ? (
          <View key={season.year} style={s.ahead}>
            <H size={19}>{`${season.year} Season`}</H>
            <T tone="muted">{game?.date.endsWith(String(season.year)) ? `Starts with the game on ${longDate(game.date)}.` : 'Starts with its first game.'}</T>
          </View>
        ) : (
          <View key={season.year} onLayout={(e) => {
            if (jump !== season.year) return
            setJump(null)
            scroll.current?.scrollTo({ y: season === years[0] ? 0 : e.nativeEvent.layout.y - 160, animated: false })
          }}>
            {/* Keyed by view so that See all never carries over to another table. */}
            <SeasonCard key={String(open[season.year])} season={season} live={live} league={league} view={open[season.year] ?? null}
              onView={(view) => setViews((v) => ({ ...v, [season.year]: view }))} />
          </View>
        )
      ))}
    </>
  )
}

/** Null while nobody has played or the top two are level on every count. */
function leaderOf([first, second]: QuarterlyEntry[]): string | null {
  if (!first || first.played === 0) return null
  return second && compareStandings(first, second) === 0 ? null : first.name
}

/** What a tile says under its name: the champion, the leader while live, or why there is neither. */
interface Tile { name?: string | null; note: string; spoken: string; live?: boolean; disabled?: boolean }
const LIVE = { note: 'Live', spoken: 'live', live: true }
const AHEAD = { note: 'To come', spoken: 'to come', disabled: true }
const EMPTY = { note: 'N/A', spoken: 'no data' }
const UNFINISHED = { note: 'DNF', spoken: 'did not finish' }

function tileOf(view: SeasonView, { year, quarters, annual }: HonoursYear, live: QuarterlyTableResult): Tile {
  if (view === 'year') {
    return annual.status === 'in_progress' ? { ...LIVE, name: leaderOf(annual.entries) } : { ...(annual.gamesPlayed > 0 ? UNFINISHED : EMPTY), name: annual.champion }
  }
  const quarter = quarters.find((q) => q.q === view)
  if (quarter?.status === 'in_progress') return { ...LIVE, name: leaderOf(tableFor(live, year, view)?.allEntries ?? []) }
  if (quarter?.status === 'upcoming') return AHEAD
  return { ...(annual.unfinishedQuarters.includes(view) ? UNFINISHED : EMPTY), name: quarter?.champion, disabled: !quarter }
}

/** 'Weeks 27–39 · 7 Jul – 29 Sep', or 'Apr – Jun' before any game. */
function quarterDates({ weekRange, dateRange }: QuarterSummary): string {
  const [from, to] = [dateRange.from, dateRange.to].map((d) => d.split(' ').slice(0, 2).join(' ').replace(/^0/, ''))
  if (!weekRange) {
    const [first, last] = [from.split(' ')[1], to.split(' ')[1]]
    return first === last ? first : `${first} – ${last}`
  }
  return `${weekRange.from === weekRange.to ? `Week ${weekRange.from}` : `Weeks ${weekRange.from}–${weekRange.to}`} · ${from} – ${to}`
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

/** Why a finished table has no champion. */
function noChampion(quarter: QuarterSummary | undefined, annual: AnnualSummary): string {
  if (quarter) {
    return quarter.belowMinimum
      ? `Only ${plural(quarter.gamesPlayed ?? 0, 'game')} played. A quarter needs ${MIN_QUARTER_GAMES} to crown a champion and hand out awards.`
      : 'A week is still missing its result. The champion is crowned once every week has one.'
  }
  const crowned = annual.quarterChampions.length
  return crowned >= MIN_CROWNED_QUARTERS
    ? 'A week is still missing its result. The champion is crowned once every week has one.'
    : `${crowned === 0 ? 'No quarter' : `Only ${plural(crowned, 'quarter')}`} had a champion. A year needs ${MIN_CROWNED_QUARTERS} to crown one.`
}

function SeasonCard({ season, live, league, view, onView }: {
  season: HonoursYear; live: QuarterlyTableResult; league: LeagueView; view: SeasonView | null; onView: (view: SeasonView | null) => void
}) {
  const { year, annual, quarters } = season
  const quarter = quarters.find((q) => q.q === view)
  const heading = view === 'year'
    ? { title: annual.status === 'in_progress' ? 'Full year so far' : 'Full year', sub: `${year} · ${plural(annual.gamesPlayed, 'game')} played`, done: annual.status === 'completed' }
    : quarter && { title: `${quarter.seasonName} quarter`, sub: quarterDates(quarter), done: quarter.status === 'completed' }
  // Undefined while the open table has no games.
  const table = view ? seasonTablesFrom([season], live).find((t) => t.q === (view === 'year' ? null : view)) : undefined

  return (
    <View style={[s.card, heading && s.cardOpen]}>
      <View style={{ padding: 14 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 2, marginBottom: 12 }}>
          <H size={19}>{`${year} Season`}</H>
          <Label size={10} tone="faint">{`${season.completedCount} of 4 complete`}</Label>
        </Row>
        <Row gap={5} style={{ alignItems: 'stretch' }}>
          {VIEWS.map((v) => (
            <Fragment key={v}>
              {v === 'year' && <View style={s.rule} />}
              <SeasonTile label={v === 'year' ? 'Year' : `Q${v}`} spoken={v === 'year' ? `Full year ${year}` : `Q${v} ${year}`} tile={tileOf(v, season, live)} on={view === v} onPress={() => onView(view === v ? null : v)} />
            </Fragment>
          ))}
        </Row>
      </View>
      {heading && (
        <>
          <Row gap={12} style={s.heading}>
            <View style={{ flex: 1, gap: 4 }}>
              <H size={16}>{heading.title}</H>
              <Label size={10} tone="faint" numberOfLines={1}>{heading.sub}</Label>
            </View>
            {heading.done ? <Badge size={9.5} style={s.status}>Completed</Badge> : <Badge kind="sky" dot size={9.5} style={s.status}>In progress</Badge>}
          </Row>
          {table ? <Table table={table} quarter={quarter} season={season} live={live} league={league} /> : <EmptyState message="The table starts with the first game." />}
        </>
      )}
    </View>
  )
}

function SeasonTile({ label, spoken, tile, on, onPress }: { label: string; spoken: string; tile: Tile; on: boolean; onPress: () => void }) {
  const { name, note, live, disabled } = tile
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ expanded: on, disabled }} disabled={disabled} onPress={onPress}
      accessibilityLabel={`${spoken}, ${name ? `${name} ${live ? 'leads' : 'won'}` : tile.spoken}`}
      style={({ pressed }) => [s.tile, on && s.tileOn, disabled && s.tileAhead, pressed && { opacity: 0.8 }]}>
      <T weight="mono" size={14} tone={on ? 'skyInk' : disabled ? 'ghost' : 'text'} maxFontSizeMultiplier={1.1}>{label}</T>
      <Row gap={4} style={{ maxWidth: '100%' }}>
        {live && <View style={[s.dot, on && { backgroundColor: color.skyInk }]} />}
        <T weight="bodyMedium" size={12} numberOfLines={1} maxFontSizeMultiplier={1.1} tone={on ? 'skyInk' : disabled ? 'ghost' : live ? 'skyLight' : name ? 'lime' : 'faint'} style={{ flexShrink: 1 }}>{name ? name.split(' ')[0] : note}</T>
      </Row>
    </Pressable>
  )
}

function Table({ table, quarter, season: { year, annual }, live, league }: {
  table: SeasonTable; quarter: QuarterSummary | undefined; season: HonoursYear; live: QuarterlyTableResult; league: LeagueView
}) {
  const [all, setAll] = useState(false)
  const { entries } = table
  const me = league.claim.playerName
  const standing = table.live ? getQuarterStanding(entries, me) : null
  const progress = !table.live ? null : quarter ? tableFor(live, year, quarter.q) : { gamesLeft: annual.gamesLeft, gamesTotal: annual.gamesPlayed + annual.gamesLeft }

  const share = () => {
    const text = quarter?.champion
      ? buildQuarterShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, quarter })
      : buildTableShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, table })
    return send(withShareLink(text, league.share.tableUrls[tableShareKey(table)]))
  }

  return (
    <>
      {!table.live && !table.champion && <T tone="muted" style={s.note}>{noChampion(quarter, annual)}</T>}
      {quarter?.awards && quarter.awards.some((a) => a.key !== 'champion') && <View style={{ borderBottomWidth: 1, borderColor: color.border }}><Medals awards={quarter.awards} raised /></View>}
      <TableHead />
      <TableRows rows={tableRows(all ? entries : entries.slice(0, PAGE_SIZE), standing)} me={me} highlight={table.live ? me : table.champion} />
      {entries.length > PAGE_SIZE && <Button small kind="outline" title={all ? 'See less' : `See all ${entries.length}`} onPress={() => setAll(!all)} style={{ alignSelf: 'center', marginTop: 2, marginBottom: 14 }} />}
      {progress && progress.gamesLeft > 0 && <QuarterProgress gamesLeft={progress.gamesLeft} gamesTotal={progress.gamesTotal} />}
      <View style={s.share}><ShareButton kind={table.champion ? 'primary' : 'outline'} title={table.champion ? 'Share the glory' : 'Share this table'} onPress={share} /></View>
    </>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  cardOpen: { borderColor: color.borderActive, boxShadow: cardShadow },
  ahead: { gap: 3, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 14 },
  rule: { width: 1, marginVertical: 8, backgroundColor: color.borderStrong },
  tile: { flex: 1, minWidth: 0, minHeight: 60, alignItems: 'center', justifyContent: 'center', gap: 4, paddingHorizontal: 2, paddingVertical: 8, borderWidth: 1, borderColor: color.borderStrong, borderRadius: 8, backgroundColor: color.surface2 },
  tileOn: { borderColor: color.sky, backgroundColor: color.sky },
  tileAhead: { borderStyle: 'dashed', borderColor: color.border, backgroundColor: 'transparent' },
  dot: { width: 5, height: 5, borderRadius: 3, backgroundColor: color.sky },
  heading: { paddingHorizontal: 16, paddingBottom: 14, borderBottomWidth: 1, borderColor: color.border },
  status: { minHeight: 26, paddingHorizontal: 9 },
  note: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, lineHeight: 20 },
  share: { borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingVertical: 13 },
})
