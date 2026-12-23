'use client'

import { Fragment, useEffect, useState } from 'react'
import { cn, buildQuarterShareText, buildTableShareText, compareStandings, shareOrCopy, withShareLink, tableShareKey, formatGoalDiff, formatPointsPerGame } from '@/lib/utils'
import { getQuarterStanding, tableFor, MIN_CROWNED_QUARTERS, MIN_QUARTER_GAMES, seasonTablesFrom } from '@/lib/sidebar-stats'
import type { AnnualSummary, QuarterSummary, HonoursYear, QuarterlyEntry, QuarterlyTableResult, QuarterStanding } from '@/lib/sidebar-stats'
import {
  buildQuarterTableRows,
  QuarterProgress,
  QuarterTableColumnLabels,
  QuarterTableRows,
} from '@/components/QuarterTable'

interface HonoursSectionProps {
  data: HonoursYear[]
  leagueName: string
  leagueSlug: string
  /** The sidebar's quarterly table, shown for the in-progress quarter. */
  liveTable?: QuarterlyTableResult | null
  /** The linked viewer's place in the live table, or null for unlinked viewers. */
  standing?: QuarterStanding | null
  /** The viewer's linked player, highlighted in the annual table while the year is in progress. */
  linkedPlayerName?: string | null
  /** Signed share links for tables with games, keyed '2026-3' for a quarter and '2026' for the year. */
  shareUrls?: Record<string, string>
}

const PAGE_SIZE = 10

// ── Subtitle text ─────────────────────────────────────────────────────────────

/** 'Weeks 27–39 · 07 Jul – 29 Sep'. The season card's heading already gives the year, so the dates leave it out. */
function quarterSubtitle({ weekRange, dateRange }: QuarterSummary): string {
  const [fromDay, fromMonth] = dateRange.from.split(' ')
  const [toDay, toMonth] = dateRange.to.split(' ')
  if (!weekRange) {
    // No game data yet: show "Apr – Jun" from the dateRange strings
    return fromMonth === toMonth ? fromMonth : `${fromMonth} – ${toMonth}`
  }
  const weekLabel = weekRange.from === weekRange.to
    ? `Week ${weekRange.from}`
    : `Weeks ${weekRange.from}–${weekRange.to}`
  return `${weekLabel} · ${fromDay} ${fromMonth} – ${toDay} ${toMonth}`
}

// ── Live dot ──────────────────────────────────────────────────────────────────

/** A dot sending out a ripple. With reduced motion on it fades gently in place instead. */
function LiveDot({ className }: { className?: string }) {
  return (
    <span aria-hidden className={cn('relative size-[5px] shrink-0 rounded-full bg-current text-[#38bdf8] motion-reduce:animate-cf-pulse', className)}>
      <span className="absolute inset-0 rounded-full bg-current animate-cf-ripple motion-reduce:hidden" />
    </span>
  )
}

// ── Status pill ───────────────────────────────────────────────────────────────

/** Upcoming quarters have a disabled tab and never open, so they have no pill. */
function StatusPill({ status }: { status: QuarterSummary['status'] }) {
  const base = 'inline-flex items-center gap-1.5 font-plex text-[9px] font-bold uppercase tracking-[.14em] rounded border px-2.5 py-[5px] whitespace-nowrap shrink-0'
  if (status === 'completed') {
    return (
      <span className={cn(base, 'border-[#223a5c] text-[#8ba4c4]')}>
        Completed
      </span>
    )
  }
  return (
    <span className={cn(base, 'bg-[#38bdf8]/12 border-[#38bdf8]/40 text-[#7dd3fc]')}>
      <LiveDot />
      In progress
    </span>
  )
}

// ── Tables ────────────────────────────────────────────────────────────────────

function SeeAllButton({ showAll, total, onToggle }: { showAll: boolean; total: number; onToggle: () => void }) {
  if (total <= PAGE_SIZE) return null
  return (
    <div className="mt-3 flex justify-center">
      <button
        type="button"
        onClick={onToggle}
        className="h-7 px-3 rounded border border-[#223a5c] font-plex text-[9.5px] font-bold uppercase tracking-[.12em] text-[#8ba4c4] hover:border-[#38bdf8] hover:text-white transition-colors"
      >
        {showAll ? 'See Less' : `See All (${total})`}
      </button>
    </div>
  )
}

/** Final standings, with the champion's row highlighted once there is one. */
function FinalTable({ entries, crowned }: { entries: QuarterlyEntry[]; crowned: boolean }) {
  const [showAll, setShowAll] = useState(false)
  const visibleEntries = showAll ? entries : entries.slice(0, PAGE_SIZE)

  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-1 pb-2 mb-1 border-b border-[#17263c] font-plex text-[8.5px] font-bold uppercase tracking-[.16em] text-[#4f688a]">
        <span className="flex-1">Player</span>
        <span className="w-6 text-center">P</span>
        <span className="w-5 text-center">W</span>
        <span className="w-5 text-center">D</span>
        <span className="w-5 text-center">L</span>
        <span className="w-7 text-center">GD</span>
        <span className="w-8 text-center">PPG</span>
        <span className="w-[30px] text-right text-[#6f88a8]">Pts</span>
      </div>
      <div className="flex flex-col gap-0.5">
        {visibleEntries.map((e, i) => (
          <div
            key={e.name}
            className={cn(
              'flex items-center gap-1 p-1 -mx-1 rounded',
              crowned && i === 0 && 'bg-[#38bdf8]/7'
            )}
          >
            <span className={cn(
              'font-plex text-[10px] font-bold w-4 text-left shrink-0',
              crowned && i === 0 ? 'text-[#38bdf8]' : 'text-[#4f688a]'
            )}>
              {i + 1}
            </span>
            <span className={cn(
              'font-inter-body text-[13px] flex-1 truncate',
              crowned && i === 0 ? 'font-bold text-[#f4f9ff]' : 'font-medium text-[#8ba4c4]'
            )}>
              {e.name}
            </span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-6 text-center shrink-0">{e.played}</span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-5 text-center shrink-0">{e.won}</span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-5 text-center shrink-0">{e.drew}</span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-5 text-center shrink-0">{e.lost}</span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-7 text-center shrink-0">{formatGoalDiff(e.goalDiff)}</span>
            <span className="font-plex text-[11px] text-[#6f88a8] w-8 text-center shrink-0">{formatPointsPerGame(e)}</span>
            <span className={cn(
              'font-plex text-[13px] font-bold w-[30px] text-right shrink-0',
              crowned && i === 0 ? 'text-[#38bdf8]' : 'text-[#dff1ff]'
            )}>
              {e.points}
            </span>
          </div>
        ))}
      </div>
      <SeeAllButton showAll={showAll} total={entries.length} onToggle={() => setShowAll(v => !v)} />
    </div>
  )
}

// ── Share ─────────────────────────────────────────────────────────────────────

/** Shares the open table. A crowned one gets the loud button. */
function ShareTableButton({ text, crowned }: { text: string; crowned: boolean }) {
  const [copied, setCopied] = useState(false)

  async function handleShare() {
    if (await shareOrCopy(text) === 'copied') {
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }

  return (
    <div className="border-t border-[#1b2c46] px-4 py-3.5">
      <button
        type="button"
        onClick={handleShare}
        className={cn(
          'w-full h-[38px] rounded text-[13px] font-bold transition-colors',
          crowned
            ? 'bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#05101d]'
            : 'border border-[#223a5c] text-[#f4f9ff] hover:border-[#38bdf8]',
        )}
      >
        {crowned
          ? copied ? 'Copied. Go and brag' : 'Share the glory'
          : copied ? 'Copied' : 'Share this table'}
      </button>
    </div>
  )
}

// ── No champion banner ────────────────────────────────────────────────────────

/** Sits above a finished table to say why nobody was crowned. */
function NoChampionBanner({ children }: { children: React.ReactNode }) {
  return (
    <div className="border-b border-dashed border-[#223a5c] px-4 py-2.5 flex items-center gap-3">
      <div className="w-[3px] h-[26px] rounded-sm bg-[#6f88a8] opacity-50 shrink-0" />
      <p className="font-inter-body text-xs leading-normal text-[#6f88a8]">{children}</p>
    </div>
  )
}

/** Why a finished year has no champion: too few crowned quarters, or a week still without a result. */
function annualShortfall({ quarterChampions }: AnnualSummary): string {
  const crowned = quarterChampions.length
  if (crowned >= MIN_CROWNED_QUARTERS) {
    return 'A week is still missing its result. The champion is crowned once every week has one.'
  }
  return `${crowned === 0 ? 'No quarter' : `Only ${crowned} quarter`} had a champion. A year needs ${MIN_CROWNED_QUARTERS} quarters with at least ${MIN_QUARTER_GAMES} games each to crown one.`
}

// ── Quarter body (completed only) ─────────────────────────────────────────────

function CompletedQuarterBody({ quarter }: { quarter: QuarterSummary }) {
  // A short quarter shows its table but has no champion row to highlight.
  const crowned = !quarter.belowMinimum

  return (
    <>
      {quarter.belowMinimum && (
        <NoChampionBanner>
          {quarter.gamesPlayed === 1 ? 'Only 1 game' : `Only ${quarter.gamesPlayed ?? 0} games`} played. A quarter needs {MIN_QUARTER_GAMES} to crown a champion and hand out awards.
        </NoChampionBanner>
      )}

      {quarter.awards && quarter.awards.length > 0 && (
        <div className="flex gap-2 overflow-x-auto border-b border-[#1b2c46] px-3.5 py-3 scrollbar-hide">
          {quarter.awards.map(award => (
            <div
              key={award.key}
              className="flex-shrink-0 flex flex-col gap-1 min-w-[124px] rounded-lg border border-[#1b2c46] bg-[#0c1728] px-3 py-2.5"
            >
              <span className="font-plex text-[8.5px] font-bold uppercase tracking-[.16em] text-[#a78bfa]">
                {award.nickname}
              </span>
              <span className="font-inter-body text-xs font-bold text-[#f4f9ff]">{award.player}</span>
              <span className="font-plex text-[9px] uppercase tracking-[.08em] text-[#6f88a8]">{award.stat}</span>
            </div>
          ))}
        </div>
      )}

      <FinalTable entries={quarter.entries ?? []} crowned={crowned} />
    </>
  )
}

// ── Quarter body (in progress only) ───────────────────────────────────────────

function EmptyTable({ message }: { message: string }) {
  return (
    <div className="px-4 py-2.5 flex items-center gap-3">
      <div className="w-[3px] h-[26px] rounded-sm bg-[#38bdf8] opacity-50 shrink-0" />
      <p className="font-inter-body text-xs leading-normal text-[#6f88a8]">{message}</p>
    </div>
  )
}

function LiveQuarterBody({
  table,
  standing,
}: {
  table: QuarterlyTableResult | null
  standing: QuarterStanding | null
}) {
  if (!table || table.entries.length === 0) {
    return (
      <EmptyTable message="The live table will appear here once the first game is played" />
    )
  }

  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-1 pb-2 mb-1 border-b border-[#17263c] font-plex text-[8.5px] font-bold uppercase tracking-[.16em] text-[#4f688a]">
        <span className="flex-1">Player</span>
        <QuarterTableColumnLabels size="page" />
      </div>
      <QuarterTableRows
        rows={buildQuarterTableRows(table.entries, standing)}
        highlightName={standing ? standing.entry.name : null}
        size="page"
      />
      {table.gamesLeft > 0 && <QuarterProgress gamesLeft={table.gamesLeft} gamesTotal={table.gamesTotal} />}
    </div>
  )
}

// ── Annual body ───────────────────────────────────────────────────────────────

function AnnualBody({ annual, linkedPlayerName }: { annual: AnnualSummary; linkedPlayerName: string | null }) {
  const [showAll, setShowAll] = useState(false)
  const { entries, gamesLeft, gamesPlayed } = annual

  if (entries.length === 0) {
    return <EmptyTable message="The annual table will appear here once the first game is played" />
  }
  if (annual.status === 'completed') {
    return (
      <>
        {!annual.champion && <NoChampionBanner>{annualShortfall(annual)}</NoChampionBanner>}
        <FinalTable entries={entries} crowned={Boolean(annual.champion)} />
      </>
    )
  }

  const standing = getQuarterStanding(entries, linkedPlayerName)
  return (
    <div className="px-4 py-3">
      <div className="flex items-center gap-1 pb-2 mb-1 border-b border-[#17263c] font-plex text-[8.5px] font-bold uppercase tracking-[.16em] text-[#4f688a]">
        <span className="flex-1">Player</span>
        <QuarterTableColumnLabels size="page" />
      </div>
      <QuarterTableRows
        rows={buildQuarterTableRows(showAll ? entries : entries.slice(0, PAGE_SIZE), standing)}
        highlightName={standing ? standing.entry.name : null}
        size="page"
      />
      <SeeAllButton showAll={showAll} total={entries.length} onToggle={() => setShowAll(v => !v)} />
      {gamesLeft > 0 && <QuarterProgress gamesLeft={gamesLeft} gamesTotal={gamesPlayed + gamesLeft} />}
    </div>
  )
}

// ── Tabs ──────────────────────────────────────────────────────────────────────

/** A season card shows one quarter, or the whole year. */
type SeasonView = 1 | 2 | 3 | 4 | 'year'

const VIEWS: SeasonView[] = [1, 2, 3, 4, 'year']

/** The leader's name, or null while nobody has played or the top two are level on every count. */
function leaderOf(entries: QuarterlyEntry[]): string | null {
  const [first, second] = entries
  if (!first || first.played === 0) return null
  return second && compareStandings(first, second) === 0 ? null : first.name
}

interface TabState {
  /** The champion, or the leader while live. */
  name?: string | null
  /** Shown instead of a name. `spoken` is its screen reader wording. */
  note: { text: string; spoken: string }
  live?: boolean
  disabled?: boolean
}

const NOTES = {
  live: { text: 'Live', spoken: 'live' },
  upcoming: { text: 'To come', spoken: 'to come' },
  /** Nothing was played. */
  noData: { text: 'N/A', spoken: 'no data' },
  /** Games were played, but not enough of them counted to crown a champion. */
  unfinished: { text: 'DNF', spoken: 'did not finish' },
}

function quarterTab(q: number, { quarters, annual }: HonoursYear, liveTable: QuarterlyTableResult | null): TabState {
  const quarter = quarters.find(s => s.q === q)
  if (quarter?.status === 'in_progress') return { name: leaderOf(liveTable?.allEntries ?? []), note: NOTES.live, live: true }
  if (quarter?.status === 'upcoming') return { note: NOTES.upcoming, disabled: true }
  return {
    name: quarter?.champion,
    note: annual.unfinishedQuarters.includes(q) ? NOTES.unfinished : NOTES.noData,
    disabled: !quarter,
  }
}

function annualTab(annual: AnnualSummary): TabState {
  if (annual.status === 'in_progress') return { name: leaderOf(annual.entries), note: NOTES.live, live: true }
  return { name: annual.champion, note: annual.gamesPlayed > 0 ? NOTES.unfinished : NOTES.noData }
}

/** Stands in while there is no leader to name. It inverts on the selected tab, whose background is the accent colour. */
function LiveTag({ selected }: { selected: boolean }) {
  return (
    <span className={cn(
      'inline-flex items-center gap-1 rounded-[3px] border px-1 py-[3px] font-plex text-[9px] font-bold uppercase leading-none tracking-[.04em]',
      selected ? 'border-[#05101d] bg-[#05101d] text-[#7dd3fc]' : 'border-[#38bdf8]/40 bg-[#38bdf8]/12 text-[#7dd3fc]',
    )}>
      <LiveDot />
      Live
    </span>
  )
}

function SeasonTab({
  id,
  label,
  longLabel,
  tab,
  selected,
  onSelect,
}: {
  id: string
  label: string
  longLabel: string
  tab: TabState
  selected: boolean
  onSelect: () => void
}) {
  const { name, note, live = false, disabled = false } = tab
  const spoken = `${longLabel}, ${name ? `${name} ${live ? 'leads' : 'won'}` : note.spoken}`
  return (
    <button
      id={id}
      type="button"
      onClick={onSelect}
      disabled={disabled}
      aria-pressed={selected}
      aria-label={spoken}
      className={cn(
        'min-w-0 min-h-[58px] scroll-mt-24 flex flex-col items-center justify-center gap-1 rounded-lg border px-1 py-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#7dd3fc]',
        selected
          ? 'border-[#38bdf8] bg-[#38bdf8] text-[#05101d]'
          : 'border-[#223a5c] bg-[#0c1728] text-[#f4f9ff] hover:border-[#38bdf8]',
        disabled && 'border-dashed border-[#1b2c46] bg-transparent text-[#4f688a] hover:border-[#1b2c46]',
      )}
    >
      <span className="font-plex text-[13px] font-bold leading-none">{label}</span>
      {live && !name ? <LiveTag selected={selected} /> : (
        <span className={cn(
          'flex max-w-full items-center gap-1 font-inter-body text-[11px] font-medium',
          !selected && (disabled ? 'text-[#4f688a]' : live ? 'text-[#7dd3fc]' : name ? 'text-[#bef264]' : 'text-[#6f88a8]'),
        )}>
          {live && <LiveDot className={selected ? 'text-[#05101d]' : undefined} />}
          <span className="truncate">{name ? name.split(' ')[0] : note.text}</span>
        </span>
      )}
    </button>
  )
}

// ── Season card ───────────────────────────────────────────────────────────────

function SeasonCard({
  season,
  view,
  onViewChange,
  leagueName,
  leagueSlug,
  liveTable,
  standing,
  linkedPlayerName,
  shareUrls,
}: {
  season: HonoursYear
  /** null keeps the card to its tabs. */
  view: SeasonView | null
  onViewChange: (view: SeasonView | null) => void
  leagueName: string
  leagueSlug: string
  liveTable: QuarterlyTableResult | null
  standing: QuarterStanding | null
  linkedPlayerName: string | null
  shareUrls: Record<string, string>
}) {
  const { year, annual } = season
  const quarter = season.quarters.find(s => s.q === view)
  // Null while the open table has no games to share.
  const table = view && seasonTablesFrom([season], liveTable).find(t => t.q === (view === 'year' ? null : view))
  const heading = view === 'year'
    ? {
        title: annual.status === 'in_progress' ? 'Full year so far' : 'Full year',
        subtitle: `${year} · ${annual.gamesPlayed} ${annual.gamesPlayed === 1 ? 'game' : 'games'} played`,
        status: annual.status,
      }
    : quarter && { title: `${quarter.seasonName} quarter`, subtitle: quarterSubtitle(quarter), status: quarter.status }

  return (
    <section
      aria-label={`${year} season`}
      className={cn(
        'overflow-hidden rounded-xl border bg-[#0a1421]',
        heading ? 'border-[#2c4a72] shadow-[0_18px_44px_rgba(0,0,0,.42)]' : 'border-[#1b2c46]',
      )}
    >
      <div className="p-3.5">
        <div className="flex items-baseline justify-between px-0.5 mb-2.5">
          <h2 className="text-[17px] font-bold tracking-[-.02em] text-[#f4f9ff]">{year} Season</h2>
          <span className="font-plex text-[9px] font-bold uppercase tracking-[.18em] text-[#6f88a8]">
            {season.completedCount} of 4 complete
          </span>
        </div>
        <div role="group" aria-label={`${year} quarters and full year`} className="grid grid-cols-[repeat(4,minmax(0,1fr))_1px_minmax(0,1fr)] gap-[5px]">
          {VIEWS.map(v => {
            const isYear = v === 'year'
            const tab = isYear
              ? annualTab(annual)
              : quarterTab(v, season, tableFor(liveTable, year, v))
            return (
              <Fragment key={v}>
                {isYear && <span aria-hidden className="my-2 bg-[#223a5c]" />}
                <SeasonTab
                  id={isYear ? `y-${year}` : `q-${year}-${v}`}
                  label={isYear ? 'Year' : `Q${v}`}
                  longLabel={isYear ? `Full year ${year}` : `Q${v} ${year}`}
                  tab={tab}
                  selected={view === v}
                  onSelect={() => onViewChange(view === v ? null : v)}
                />
              </Fragment>
            )
          })}
        </div>
      </div>

      {heading && (
        <>
          <div className="flex items-center gap-3 border-b border-[#1b2c46] px-4 pb-3.5">
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold tracking-[-.01em] text-[#f4f9ff]">{heading.title}</p>
              <p className="mt-[3px] font-plex text-[9px] uppercase tracking-[.12em] text-[#6f88a8] truncate">{heading.subtitle}</p>
            </div>
            <StatusPill status={heading.status} />
          </div>
          {/* Keyed by view so See All and Copied never carry over to another table. */}
          {view === 'year' && <AnnualBody key="year" annual={annual} linkedPlayerName={linkedPlayerName} />}
          {quarter?.status === 'in_progress' && (
            <LiveQuarterBody key={quarter.q} table={tableFor(liveTable, year, quarter.q)} standing={standing} />
          )}
          {quarter?.status === 'completed' && <CompletedQuarterBody key={quarter.q} quarter={quarter} />}
          {table && (
            <ShareTableButton
              key={`share-${view}`}
              text={withShareLink(
                quarter?.champion
                  ? buildQuarterShareText({ leagueName, leagueSlug, quarter })
                  : buildTableShareText({ leagueName, leagueSlug, table }),
                shareUrls[tableShareKey(table)],
              )}
              crowned={Boolean(table.champion)}
            />
          )}
        </>
      )}
    </section>
  )
}

// ── Section ───────────────────────────────────────────────────────────────────

type OpenViews = Record<number, SeasonView | null>

/**
 * The page opens on the live quarter. Before its first game that table is empty,
 * so the last completed quarter opens instead, whichever year it was in.
 */
function initialViews(data: HonoursYear[], liveTable: QuarterlyTableResult | null): OpenViews {
  const quarters = data.flatMap(y => y.quarters)
  const live = quarters.find(s => s.status === 'in_progress')
  const liveHasGames = live && (tableFor(liveTable, live.year, live.q)?.allEntries.some(e => e.played > 0) ?? false)
  const latest = quarters
    .filter(s => s.status === 'completed')
    .sort((a, b) => b.year - a.year || b.q - a.q)[0]
  const open = liveHasGames ? live : latest ?? live
  return open ? { [open.year]: open.q as SeasonView } : {}
}

export function HonoursSection({ data, leagueName, leagueSlug, liveTable = null, standing = null, linkedPlayerName = null, shareUrls = {} }: HonoursSectionProps) {
  const [views, setViews] = useState<OpenViews>(() => initialViews(data, liveTable))

  // Deep links: a shared quarter (…/honours#q-<year>-<q>) or a full year
  // (…/honours#y-<year>) opens that table and scrolls its card into view on load.
  useEffect(() => {
    const match = window.location.hash.match(/^#(?:q-(\d+)-([1-4])|y-(\d+))$/)
    if (!match) return
    const year = Number(match[1] ?? match[3])
    const view = match[2] ? (Number(match[2]) as SeasonView) : 'year'
    const season = data.find(y => y.year === year)
    const exists = view === 'year'
      ? Boolean(season)
      : season?.quarters.some(s => s.q === view && s.status !== 'upcoming')
    if (!exists) return
    // The hash is only readable after hydration, so open the table from a
    // frame callback, then wait a frame for it to render before scrolling.
    requestAnimationFrame(() => {
      setViews(prev => ({ ...prev, [year]: view }))
      requestAnimationFrame(() => {
        document.getElementById(window.location.hash.slice(1))?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      })
    })
  }, [data])

  if (data.length === 0) {
    return (
      <div className="py-16 text-center">
        <p className="font-inter-body text-[13px] text-[#6f88a8]">No quarters to display yet.</p>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-[18px]">
      {data.map(season => (
        <SeasonCard
          key={season.year}
          season={season}
          view={views[season.year] ?? null}
          onViewChange={view => setViews(prev => ({ ...prev, [season.year]: view }))}
          leagueName={leagueName}
          leagueSlug={leagueSlug}
          liveTable={liveTable}
          standing={standing}
          linkedPlayerName={linkedPlayerName}
          shareUrls={shareUrls}
        />
      ))}
    </div>
  )
}
