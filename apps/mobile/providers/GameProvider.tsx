// The league's next game and everything an admin can do with it. Overview, the
// bar above the tabs and the match page all work on this one copy, so a squad
// half picked on one is still there on another.
import { getNextMatchDate, isPastDeadline } from '@/lib/dates'
import { buildShareText, withShareLink } from '@/lib/shareText'
import type { ScheduledWeek } from '@/lib/types'
import { useLineupBuilder } from '@/lib/useLineupBuilder'
import { getNextMatchSeed, getNextWeekNumber, seasonOfDate } from '@/lib/utils'
import { createContext, useContext, useState } from 'react'
import { Alert } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { ResultSheet } from '~/ui/ResultSheet'
import { send } from '~/ui/share'
import { TeamBuilder } from '~/ui/TeamBuilder'
import { useLeague, type LeagueView } from './LeagueProvider'

export type GameState = 'none' | 'set' | 'played' | 'cancelled'

interface NextGame {
  week: number
  season: string
  date: string
  kickoff: string | null
  /** No teams yet, teams set, kicked off and waiting for its result, or cancelled. */
  state: GameState
  lineup: ScheduledWeek | null
  busy: boolean
  error: string | null
  pickTeams: () => void
  enterResult: (game?: ScheduledWeek) => void
  cancel: () => void
  /** Undefined once it is too late to put the game back on. */
  reactivate?: () => void
  share: () => Promise<void>
  /** What an admin does next with it, if anything. */
  action?: { title: string; busy: boolean; onPress: () => void }
}

const GameContext = createContext<NextGame | null>(null)
/** Null until the league has loaded. */
export const useNextGame = () => useContext(GameContext)

const NOBODY: LeagueView['players'] = []
const NO_WEEKS: LeagueView['weeks'] = []

export function GameProvider({ children }: { children: React.ReactNode }) {
  const { view } = useLeague()
  const players = view?.players ?? NOBODY
  const weeks = view?.weeks ?? NO_WEEKS
  const builder = useLineupBuilder({ allPlayers: players, weeks })
  const [building, setBuilding] = useState(false)
  const [resulting, setResulting] = useState<ScheduledWeek | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!view) return <GameContext.Provider value={null}>{children}</GameContext.Provider>

  const { league, dayIndex, reload } = view
  const kickoff = league.kickoff_time
  const game = getNextMatchSeed(weeks, kickoff)
  const date = game?.date ?? getNextMatchDate(weeks, dayIndex)
  const season = game?.season ?? seasonOfDate(date)
  const week = game?.week ?? getNextWeekNumber(weeks, season)
  const lineup = game?.status === 'scheduled' ? game : null
  const over = !!game && isPastDeadline(game.date, kickoff)
  const base = `/api/league/${league.id}`

  async function write(path: string, method: string, body?: unknown): Promise<boolean> {
    setBusy(true)
    setError(null)
    try {
      await api(`${base}${path}`, method, body)
      await reload()
      return true
    } catch (err) {
      setError(saveFailed(err))
      return false
    } finally {
      setBusy(false)
    }
  }

  async function shareLineup({ id, teamA, teamB, format, ratingA, ratingB }: { id: string | null; teamA: string[]; teamB: string[]; format: string | null; ratingA: number | null; ratingB: number | null }) {
    const text = buildShareText({
      leagueName: league.name, leagueSlug: league.slug, week, date, format: format ?? '',
      teamA, teamB, teamARating: ratingA, teamBRating: ratingB,
    })
    const link = id ? await api<{ url?: string }>(`${base}/lineup-share`, 'POST', { weekId: id }).catch(() => null) : null
    await send(withShareLink(text, link?.url))
  }

  async function saveTeams(thenShare: boolean) {
    const next = builder.toLineup()
    if (!next) return setError('There is no fair split for this squad. Change who is playing and try again.')
    setBusy(true)
    setError(null)
    try {
      const format = builder.format || null
      const saved = await api<{ weekId?: string } | null>(`${base}/lineup`, 'POST', {
        season, week, date, format, teamA: next.teamA, teamB: next.teamB,
        lineupMetadata: next.lineupMetadataForDB, teamARating: next.teamARating, teamBRating: next.teamBRating,
      })
      await reload()
      // Shared from inside the page: iOS cannot open the share sheet over one that is closing.
      if (thenShare) await shareLineup({ id: saved?.weekId ?? lineup?.id ?? null, teamA: next.teamA, teamB: next.teamB, format, ratingA: next.teamARating, ratingB: next.teamBRating })
      setBuilding(false)
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  const cancel = () => Alert.alert(`Cancel Week ${week}?`, 'This will mark the game as cancelled. You can put it back on before kick-off if plans change.', [
    { text: 'Keep it', style: 'cancel' },
    { text: 'Cancel the game', style: 'destructive', onPress: async () => { if (await write('/weeks/cancel', 'POST', { season, week, date })) setBuilding(false) } },
  ])

  const value: NextGame = {
    week, season, date, kickoff, lineup, busy, error, cancel,
    state: game?.status === 'cancelled' ? 'cancelled' : !lineup ? 'none' : over ? 'played' : 'set',
    pickTeams: () => {
      setError(null)
      if (lineup) builder.loadLineup(lineup)
      setBuilding(true)
    },
    enterResult: (other) => setResulting(other ?? lineup),
    reactivate: game?.status === 'cancelled' && !over ? () => { write(`/lineup/${game.id}`, 'DELETE') } : undefined,
    share: async () => {
      if (lineup) await shareLineup({ id: lineup.id, teamA: lineup.teamA, teamB: lineup.teamB, format: lineup.format, ratingA: lineup.team_a_rating ?? null, ratingB: lineup.team_b_rating ?? null })
    },
  }
  const act = (title: string, onPress: () => void) => { value.action = { title, busy, onPress } }
  if (value.state === 'none') act('Pick teams', value.pickTeams)
  else if (value.state === 'set') act('Edit teams', value.pickTeams)
  else if (value.state === 'played') act('Enter result', () => value.enterResult())
  else if (value.reactivate) act('Put it back on', value.reactivate)

  return (
    <GameContext.Provider value={value}>
      {children}
      {building && (
        <TeamBuilder
          builder={builder} players={players} game={value} me={view.claim.playerName}
          onSave={saveTeams}
          onClose={() => { setError(null); builder.reset(); setBuilding(false) }}
        />
      )}
      {resulting && <ResultSheet league={view} game={resulting} onClose={() => { setResulting(null); builder.clearAddedPlayers() }} />}
    </GameContext.Provider>
  )
}
