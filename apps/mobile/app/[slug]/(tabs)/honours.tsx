// Quarter and full year tables, one year at a time (components/HonoursSection.tsx on the website).
import { leagueNow } from '@/lib/dates'
import { buildQuarterShareText, buildTableShareText, tableShareKey, withShareLink } from '@/lib/shareText'
import {
  computeAllQuarters, computeQuarterlyTable, getQuarterStanding, MIN_CROWNED_QUARTERS, MIN_QUARTER_GAMES, seasonTablesFrom,
  type AnnualSummary, type HonoursYear, type QuarterAward, type QuarterlyEntry, type QuarterSummary, type SeasonTable,
} from '@/lib/sidebar-stats'
import { compareStandings } from '@/lib/standings'
import { useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Button, Chips, color, H, Label, Panel, Row, ShareButton, T } from '~/ui'
import { Glow } from '~/ui/Glow'
import { HonoursTabs } from '~/ui/HonoursTabs'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { TableHead, tableRows, TableRows } from '~/ui/QuarterTable'
import { send } from '~/ui/share'
import { SignInPrompt } from '~/ui/SignInPrompt'

const PAGE_SIZE = 10

/** One quarter, or the whole year. */
type SeasonView = 1 | 2 | 3 | 4 | 'year'
const VIEWS: SeasonView[] = [1, 2, 3, 4, 'year']
interface Picked { year: number; view: SeasonView }

export default function Seasons() {
  return (
    <LeaguePage title="Seasons" tabs={<HonoursTabs value="honours" />}>
      {(view) => (view.tier === 'public' ? <SignInPrompt tab="Seasons" signedIn={view.isAuthenticated} /> : <Body league={view} />)}
    </LeaguePage>
  )
}

const plural = (n: number, word: string) => `${n} ${n === 1 ? word : `${word}s`}`

/** The table most worth seeing in a year: the live quarter, else the latest with games, else the year. */
function firstView(tables: SeasonTable[], year: number): SeasonView {
  const quarters = tables.filter((t) => t.year === year && t.q !== null)
  const open = quarters.find((t) => t.live && t.entries.some((e) => e.played > 0)) ?? quarters.sort((a, b) => b.q! - a.q!)[0]
  return (open?.q as SeasonView | undefined) ?? 'year'
}

function Body({ league }: { league: LeagueView }) {
  const { weeks, dayIndex } = league
  const now = leagueNow()
  const years = computeAllQuarters(weeks, now, dayIndex)
  const tables = seasonTablesFrom(years, computeQuarterlyTable(weeks, now, dayIndex))
  const [picked, setPicked] = useState<Picked | null>(null)

  // A champion card on Results opens its own table: '2025-4' for a quarter, '2025' for the year.
  const { open } = useLocalSearchParams<{ open?: string }>()
  useEffect(() => {
    if (!open) return
    const [year, q] = open.split('-').map(Number)
    setPicked({ year, view: (q as SeasonView) || 'year' })
  }, [open])

  // Until the new year has a game, the last one is still the one to look at.
  const latest = years.find((y) => tables.some((t) => t.year === y.year && t.entries.some((e) => e.played > 0))) ?? years[0]
  if (!latest) return <T tone="muted" center style={{ paddingVertical: 48 }}>Tables start with your first game.</T>
  const season = years.find((y) => y.year === picked?.year) ?? latest
  const view = picked?.year === season.year ? picked.view : firstView(tables, season.year)

  return (
    <>
      <Chips options={years.map((y) => ({ value: String(y.year), label: String(y.year) }))} value={String(season.year)}
        onChange={(y) => setPicked({ year: Number(y), view: firstView(tables, Number(y)) })} />
      <SeasonCard key={`${season.year}-${view}`} season={season} tables={tables.filter((t) => t.year === season.year)} league={league} view={view} onView={(v) => setPicked({ year: season.year, view: v })} />
    </>
  )
}

/** Null while nobody has played or the top two are level on every count. */
function leaderOf([first, second]: QuarterlyEntry[]): QuarterlyEntry | null {
  if (!first || first.played === 0) return null
  return second && compareStandings(first, second) === 0 ? null : first
}

/** Why a finished table has no champion. */
function noChampion(quarter: QuarterSummary | undefined, annual: AnnualSummary): string {
  if (quarter) {
    return quarter.belowMinimum
      ? `Only ${plural(quarter.gamesPlayed ?? 0, 'game')} played. A quarter needs ${MIN_QUARTER_GAMES} to crown a champion.`
      : 'A week is still missing its result. The champion is crowned once every week has one.'
  }
  const crowned = annual.quarterChampions.length
  return crowned >= MIN_CROWNED_QUARTERS
    ? 'A week is still missing its result. The champion is crowned once every week has one.'
    : `${crowned === 0 ? 'No quarter' : 'Only 1 quarter'} had a champion. A year needs ${MIN_CROWNED_QUARTERS} to crown one.`
}

function SeasonCard({ season, tables, league, view, onView }: {
  season: HonoursYear; tables: SeasonTable[]; league: LeagueView; view: SeasonView; onView: (view: SeasonView) => void
}) {
  const [all, setAll] = useState(false)
  const { year, annual, quarters } = season
  const me = league.claim.playerName
  const quarter = quarters.find((q) => q.q === view)
  const tableOf = (v: SeasonView) => tables.find((t) => t.q === (v === 'year' ? null : v))
  // Undefined while the open table has no games.
  const table = tableOf(view)
  const entries = table?.entries ?? []
  const shown = all ? entries : entries.slice(0, PAGE_SIZE)
  const [first, second] = entries
  const leader = table && (table.live ? leaderOf(entries) : table.champion ? first : null)
  const clear = first && second ? first.points - second.points : 0
  const name = view === 'year' ? String(year) : `Q${view} ${year}`

  function share() {
    if (!table) return
    const text = quarter?.champion
      ? buildQuarterShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, quarter })
      : buildTableShareText({ leagueName: league.league.name, leagueSlug: league.league.slug, table })
    return send(withShareLink(text, league.share.tableUrls[tableShareKey(table)]))
  }

  return (
    <>
      <Panel>
        <View accessibilityRole="tablist" style={s.tabs}>
          {VIEWS.map((v) => {
            const on = v === view
            const disabled = !tableOf(v) && !on
            return (
              <Pressable key={v} accessibilityRole="tab" accessibilityLabel={v === 'year' ? `Full year ${year}` : `Quarter ${v}, ${year}`} accessibilityState={{ selected: on, disabled }} disabled={disabled} onPress={() => onView(v)} style={s.tab}>
                <T weight="mono" size={13} maxFontSizeMultiplier={1.2} style={{ letterSpacing: 0.78, color: on ? color.sky : disabled ? color.ghost : '#a9bfda' }}>{v === 'year' ? 'Year' : `Q${v}`}</T>
                {on && <View style={s.tabLine} />}
              </Pressable>
            )
          })}
        </View>

        {!table ? (
          <T tone="muted" center style={{ padding: 24 }}>{quarter?.status === 'completed' ? `No games were played in ${name}.` : 'The table starts with the first game.'}</T>
        ) : (
          <>
            <Row gap={12} style={s.lead}>
              {leader && <Glow spots={[{ tint: color.lime, opacity: 0.12, x: '8%', y: '0%', r: '55%' }]} />}
              <View style={{ flex: 1, gap: 5 }}>
                <Label tone={table.live || table.champion ? 'lime' : 'muted'}>
                  {table.live ? `Live · ${plural(table.gamesLeft, 'game')} left` : table.champion ? `Champion of ${name}` : `${name} · Final`}
                </Label>
                <H size={23} numberOfLines={1}>{leader?.name ?? (table.live ? 'Level at the top' : 'No champion')}</H>
                {leader && (
                  <Label numberOfLines={1}>
                    {[table.live && 'Leads', `${leader.points} pts`, plural(leader.won, 'win'), !table.live && clear > 0 && `${clear} clear`].filter(Boolean).join(' · ')}
                  </Label>
                )}
              </View>
              <ShareButton onPress={share} />
            </Row>
            {!table.live && !table.champion && <T tone="muted" style={s.note}>{noChampion(quarter, annual)}</T>}
            <TableHead />
            <TableRows rows={tableRows(shown, getQuarterStanding(entries, me))} highlight={me} />
            {entries.length > PAGE_SIZE && <Button small kind="link" title={all ? 'Show fewer' : `Show all ${entries.length}`} onPress={() => setAll(!all)} style={{ borderRadius: 0, borderTopColor: color.borderSoft }} />}
          </>
        )}
      </Panel>

      {quarter?.status === 'completed' && !!quarter.awards?.length && <Awards awards={quarter.awards} />}
      {view === 'year' && (annual.quarterChampions.length > 0 || annual.unfinishedQuarters.length > 0) && (
        <Panel title="Quarter champions" right={String(year)}>
          <Grid cells={[1, 2, 3, 4].map((q) => {
            const champion = annual.quarterChampions.find((c) => c.q === q)?.name
            return { key: `Q${q}`, label: `Q${q}`, value: champion ?? (annual.unfinishedQuarters.includes(q) ? 'No champion' : 'To come'), quiet: !champion }
          })} />
        </Panel>
      )}
    </>
  )
}

function Awards({ awards }: { awards: QuarterAward[] }) {
  const others = awards.filter((a) => a.key !== 'champion')
  if (others.length === 0) return null
  return <Panel title="Awards"><Grid cells={others.map((a) => ({ key: a.key, label: a.nickname, value: a.player, detail: a.stat }))} /></Panel>
}

/** Two to a row with hairlines between. */
function Grid({ cells }: { cells: { key: string; label: string; value: string; detail?: string; quiet?: boolean }[] }) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
      {cells.map((c, i) => (
        <View key={c.key} accessible style={[s.cell, i % 2 === 1 && { borderLeftWidth: 1 }, i > 1 && { borderTopWidth: 1 }]}>
          <Label tone={c.quiet ? 'muted' : 'lime'} numberOfLines={1}>{c.label}</Label>
          <H header={false} size={15} tone={c.quiet ? 'muted' : 'text'} numberOfLines={1}>{c.value}</H>
          {c.detail ? <T size={13} tone="muted" numberOfLines={1}>{c.detail}</T> : null}
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', paddingHorizontal: 6, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  tab: { flex: 1, height: 46, alignItems: 'center', justifyContent: 'center' },
  tabLine: { position: 'absolute', left: 14, right: 14, bottom: -1, height: 2, backgroundColor: color.sky },
  lead: { minHeight: 95, paddingHorizontal: 16, paddingVertical: 14, borderBottomWidth: 1, borderColor: color.border },
  note: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: color.border, lineHeight: 20 },
  cell: { width: '50%', gap: 4, paddingHorizontal: 16, paddingVertical: 11, borderColor: color.borderSoft },
})
