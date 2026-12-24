'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { cn } from '@/lib/utils'
import { autoPick } from '@/lib/autoPick'
import { parsePickerList } from '@/lib/playerUtils'
import { ewptScore, manAdvantage, winCopy, winProbability } from '@/lib/rating'
import { shareOrCopy } from '@/lib/share'
import { buildPickerShareText } from '@/lib/shareText'
import { track } from '@/lib/usage'
import type { Player, Strength } from '@/lib/types'
import { CARD, CONTAINER, GHOST_CTA, Label, PRIMARY_CTA } from '@/components/landing/ui'
import { StrengthPills } from '@/components/ui/StrengthPills'
import { handOverSquad } from '@/components/new-league/squadHandoff'
import { useSessionState } from '@/components/new-league/useSessionState'

const MIN_PLAYERS = 4
const MAX_PLAYERS = 30

interface Mark {
  strength?: Strength
  goalkeeper?: boolean
}

interface PickerDraft {
  text: string
  /** What was marked by hand, by lowercased name, so editing the list keeps it. */
  marks: Record<string, Mark>
}

/** A split changed by hand, as names. */
interface Swapped {
  a: string[]
  b: string[]
}

const EMPTY: PickerDraft = { text: '', marks: {} }
const PLACEHOLDER = '1. Alex\n2. Sam (GK)\n3. Jordan\n4. Priya'
const keyOf = (name: string) => name.toLowerCase()

/** A repeatable random source, so marking one player does not also flip which side is Team A. */
function steadyRandom() {
  let seed = 7
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

/** A name from the list as the team builder rates a player it has never seen. */
function toPlayer(name: string, strength: Strength, goalkeeper: boolean): Player {
  return {
    playerId: `picker|${keyOf(name)}`,
    name,
    played: 0, won: 0, drew: 0, lost: 0,
    timesTeamA: 0, timesTeamB: 0,
    winRate: 0, qualified: false, points: 0,
    mentality: goalkeeper ? 'goalkeeper' : 'balanced',
    strength,
    recentForm: '',
  }
}

/**
 * The line under the teams, and whether it is good news. `best`: this is the
 * most level split there is, so say that rather than call one side stronger.
 */
function verdict(teamA: Player[], teamB: Player[], best: boolean): { text: string; even: boolean } {
  const marked = [...teamA, ...teamB].some((p) => p.strength !== 'average')
  if (!marked) {
    return teamA.length === teamB.length
      ? { text: 'Even numbers. Mark who is stronger for fairer teams', even: false }
      : { text: `Team ${teamA.length > teamB.length ? 'A' : 'B'} has the extra player. Mark who is stronger to balance it`, even: false }
  }
  const { text, team } = winCopy(winProbability(ewptScore(teamA), ewptScore(teamB), manAdvantage(teamA.length, teamB.length)))
  if (team === 'even') return { text: 'Even on paper', even: true }
  return best ? { text: 'As even as these players get', even: true } : { text, even: false }
}

/**
 * The free team picker: paste a list, press one button, get two teams. Nothing
 * leaves the browser; the list is kept in the tab's sessionStorage, and Save
 * these players carries it into league setup.
 */
export function TeamPicker() {
  const router = useRouter()
  const [draft, setDraft] = useSessionState<PickerDraft>('new-league:picker', EMPTY)
  const [showTeams, setShowTeams] = useState(false)
  const [suggestion, setSuggestion] = useState(0)
  const [swapped, setSwapped] = useState<Swapped | null>(null)
  const [picked, setPicked] = useState<string | null>(null)
  const [shareNote, setShareNote] = useState<'copied' | 'failed' | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)

  const players = useMemo(
    () => parsePickerList(draft.text).map((p) => {
      const mark = draft.marks[keyOf(p.name)]
      return toPlayer(p.name, mark?.strength ?? 'average', mark?.goalkeeper ?? p.goalkeeper)
    }),
    [draft],
  )
  const count = players.length
  const ready = count >= MIN_PLAYERS && count <= MAX_PLAYERS
  const { suggestions, bestDiff } = useMemo(
    () => (showTeams && ready ? autoPick(players, undefined, undefined, steadyRandom()) : { suggestions: [], bestDiff: 0 }),
    [showTeams, ready, players],
  )

  // The teams replace the form: bring them into view and tell a screen reader.
  useEffect(() => {
    if (!showTeams) return
    window.scrollTo({ top: 0 })
    heading.current?.focus({ preventScroll: true })
  }, [showTeams])

  function resetTeams() {
    setSuggestion(0)
    setSwapped(null)
    setPicked(null)
    setShareNote(null)
  }

  function mark(name: string, change: Mark) {
    setDraft((d) => ({ ...d, marks: { ...d.marks, [keyOf(name)]: { ...d.marks[keyOf(name)], ...change } } }))
    resetTeams()
  }

  if (!showTeams || suggestions.length === 0) {
    return (
      <section className={cn(CONTAINER, 'max-w-[760px] pb-10 pt-8 sm:px-11 sm:pb-16 sm:pt-16')}>
        <div className="text-center">
          <Label className="text-[#bef264]">Free · No sign-up</Label>
          <h1 className="mt-3.5 text-balance text-[38px] font-bold leading-[.98] tracking-[-.035em] text-[#f4f9ff] sm:text-[60px]">
            5-a-side team picker
          </h1>
          <p className="mx-auto mt-4 max-w-[500px] text-pretty font-inter-body text-lg leading-[1.6] text-[#8ba4c4]">
            Paste in who is playing and get two even teams. Works for 6 and 7-a-side too.
          </p>
        </div>
        <form
          className={cn(CARD, 'mt-8')}
          onSubmit={(e) => { e.preventDefault(); if (ready) { track('teams_picked', { count }); resetTeams(); setShowTeams(true) } }}
        >
          <div className="flex min-h-14 items-center justify-between gap-3 border-b border-[#1b2c46] bg-[#0c1728] px-5">
            <label htmlFor="picker-names" className="font-plex text-[11px] font-semibold uppercase tracking-[.14em] text-[#cfe0f4]">
              Who is playing?
            </label>
            {draft.text && (
              <button type="button" onClick={() => setDraft(EMPTY)} className="h-11 font-inter-body text-sm font-semibold text-[#8ba4c4] hover:text-white">
                Clear
              </button>
            )}
          </div>
          <div className="p-4">
            <textarea
              id="picker-names"
              rows={10}
              value={draft.text}
              onChange={(e) => setDraft((d) => ({ ...d, text: e.target.value }))}
              placeholder={PLACEHOLDER}
              autoComplete="off"
              spellCheck={false}
              className="block w-full resize-y rounded-lg border border-[#223a5c] bg-[#0c1728] px-4 py-3.5 font-inter-body text-base leading-[1.6] text-[#f4f9ff] placeholder:text-[#6f88a8] focus:border-[#38bdf8] focus:outline-none focus:ring-0"
            />
            <p className="mx-0.5 mt-3 font-inter-body text-sm leading-[1.6] text-[#8ba4c4]">
              Copy the list straight from your group chat. Put (GK) after your keepers.
            </p>
            <button type="submit" disabled={!ready} className={cn(PRIMARY_CTA, 'mt-4 h-[58px] w-full text-[17px] disabled:opacity-40 disabled:hover:bg-[#38bdf8]')}>
              {count > MAX_PLAYERS ? `${count} names is too many, ${MAX_PLAYERS} is the most` : ready ? `Pick teams for ${count} players` : `Add at least ${MIN_PLAYERS} names`}
            </button>
          </div>
        </form>
      </section>
    )
  }

  const byName = new Map(players.map((p) => [p.name, p]))
  const fromNames = (names: string[]) => names.flatMap((n) => byName.get(n) ?? [])
  const current = suggestions[suggestion % suggestions.length]
  const teamA = swapped ? fromNames(swapped.a) : current.teamA
  const teamB = swapped ? fromNames(swapped.b) : current.teamB
  const line = verdict(teamA, teamB, !swapped && current.diff <= bestDiff + 0.5)

  function tap(name: string) {
    setShareNote(null)
    const inA = (n: string) => teamA.some((p) => p.name === n)
    if (picked === name) return setPicked(null)
    if (picked === null || inA(picked) === inA(name)) return setPicked(name)
    const swap = (team: Player[]) => team.map((p) => (p.name === picked ? name : p.name === name ? picked : p.name))
    setSwapped({ a: swap(teamA), b: swap(teamB) })
    setPicked(null)
  }

  async function share() {
    const outcome = await shareOrCopy(buildPickerShareText(teamA.map((p) => p.name), teamB.map((p) => p.name)), 'picker teams')
    // On a phone 'failed' usually means the share sheet was closed, which needs no message.
    if (outcome === 'failed' && 'share' in navigator && window.innerWidth < 768) return
    setShareNote(outcome === 'shared' ? null : outcome)
  }

  function save() {
    handOverSquad(players.map((p) => ({ name: p.name, strength: p.strength ?? 'average', mentality: p.mentality })))
    track('picker_players_saved', { count })
    router.push('/new')
  }

  return (
    <>
      <section className={cn(CONTAINER, 'max-w-[760px] pb-10 pt-8 sm:px-11 sm:pb-16 sm:pt-12')}>
        <div className="flex items-end justify-between gap-4">
          <div>
            <Label className="text-[#bef264]">Free · No sign-up</Label>
            <h1 ref={heading} tabIndex={-1} className="mt-2.5 text-[34px] font-bold leading-none tracking-[-.035em] text-[#f4f9ff] focus:outline-none sm:text-[52px]">
              Your teams
            </h1>
          </div>
          <button type="button" onClick={() => setShowTeams(false)} className={cn(GHOST_CTA, 'h-11 shrink-0 px-4 text-[13px]')}>
            Edit names
          </button>
        </div>

        <div className={cn(CARD, 'mt-6')}>
          <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-[#1b2c46] bg-[#0c1728] px-5 py-3.5">
            <Label className="text-[#cfe0f4]">{teamA.length} v {teamB.length}</Label>
            <p className="font-inter-body text-[13px] text-[#8ba4c4]">
              {picked ? 'Now tap someone on the other team' : 'Tap two players to swap'}
            </p>
          </div>
          <div className="px-4 pb-4 pt-[18px]">
            <div className="grid grid-cols-2 gap-x-3">
              <TeamColumn side="A" team={teamA} picked={picked} onTap={tap} />
              <TeamColumn side="B" team={teamB} picked={picked} onTap={tap} />
            </div>
            <p role="status" className={cn('mt-4 text-center font-plex text-xs font-semibold leading-normal', line.even ? 'text-[#bef264]' : 'text-[#8ba4c4]')}>
              {line.text}
            </p>
            <div className="mt-[18px] flex flex-wrap gap-2.5">
              <button type="button" onClick={share} className={cn(PRIMARY_CTA, 'h-[50px] flex-[1_1_220px] px-6 text-[15px]')}>
                {shareNote === 'copied' ? 'Copied, paste it in the chat' : 'Send to the group chat'}
              </button>
              {swapped ? (
                <button type="button" onClick={() => { setSwapped(null); setPicked(null); setShareNote(null) }} className={cn(GHOST_CTA, 'h-[50px] flex-[1_1_150px] px-5 text-[15px]')}>
                  Undo swaps
                </button>
              ) : suggestions.length > 1 && (
                <button type="button" onClick={() => { setSuggestion((suggestion + 1) % suggestions.length); setPicked(null); setShareNote(null) }} className={cn(GHOST_CTA, 'h-[50px] flex-[1_1_150px] px-5 text-[15px]')}>
                  Shuffle ({suggestion + 1}/{suggestions.length})
                </button>
              )}
            </div>
            {shareNote === 'failed' && (
              <p role="alert" className="mt-3 text-center font-inter-body text-[13px] text-[#e2686f]">Could not copy the teams. Try again.</p>
            )}
          </div>
        </div>

        <div className={cn(CARD, 'mt-4')}>
          <div className="border-b border-[#1b2c46] bg-[#0c1728] px-5 py-3.5">
            <h2 className="text-lg font-bold tracking-[-.02em] text-[#f4f9ff]">Make them fairer</h2>
            <p className="mt-0.5 font-inter-body text-sm leading-[1.6] text-[#8ba4c4]">Mark anyone who stands out. The teams update as you go.</p>
          </div>
          <ul className="flex flex-col gap-1.5 p-4">
            {players.map((p) => (
              <li key={p.playerId} className="flex items-center gap-1.5">
                <span className="min-w-0 flex-1 font-inter-body text-sm font-semibold leading-tight text-[#f4f9ff] [overflow-wrap:anywhere]">{p.name}</span>
                <StrengthPills size="touch" value={p.strength} onChange={(strength) => mark(p.name, { strength })} ariaLabel={`Strength of ${p.name}`} />
                <button
                  type="button"
                  aria-pressed={p.mentality === 'goalkeeper'}
                  aria-label={`${p.name} is a goalkeeper`}
                  onClick={() => mark(p.name, { goalkeeper: p.mentality !== 'goalkeeper' })}
                  className={cn(
                    'h-[46px] w-11 shrink-0 rounded-md border font-plex text-[9px] font-bold uppercase tracking-[.1em] transition-colors',
                    p.mentality === 'goalkeeper' ? 'border-[#a78bfa]/50 bg-[rgba(46,16,101,.6)] text-[#c4b5fd]' : 'border-[#223a5c] text-[#8ba4c4] hover:text-white',
                  )}
                >
                  GK
                </button>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-[#38bdf8]">
        <div className={cn(CONTAINER, 'flex flex-col items-start justify-between gap-6 py-11 md:flex-row md:items-center md:gap-12')}>
          <div>
            <h2 className="text-balance text-[30px] font-bold leading-[1.02] tracking-[-.035em] text-[#05101d] sm:text-[42px]">
              Next week, let the results pick the teams.
            </h2>
            <p className="mt-3 max-w-[600px] text-pretty font-inter-body text-base leading-[1.6] text-[#0b2a3f]">
              Tonight&apos;s split is your gut call. Save these {count} players as a league, add who won, and Craft
              Football learns how strong everyone really is.
            </p>
          </div>
          <button type="button" onClick={save} className={cn(PRIMARY_CTA, 'h-[58px] w-full shrink-0 bg-[#05101d] px-8 text-[17px] text-[#f4f9ff] hover:bg-[#101d31] md:w-auto')}>
            Save these players
          </button>
        </div>
      </section>
    </>
  )
}

const SIDES = {
  A: { title: 'text-right text-[#7dd3fc]', player: 'justify-end border-r-2 border-[#38bdf8] bg-[rgba(8,47,73,.55)] text-right text-[#dff1ff]', gk: 'order-first text-[#7dd3fc]' },
  B: { title: 'text-[#c4b5fd]', player: 'border-l-2 border-[#a78bfa] bg-[rgba(46,16,101,.45)] text-left text-[#efeaff]', gk: 'text-[#c4b5fd]' },
}

function TeamColumn({ side, team, picked, onTap }: { side: 'A' | 'B'; team: Player[]; picked: string | null; onTap: (name: string) => void }) {
  return (
    <div className="min-w-0">
      <h2 className={cn('border-b border-[#1b2c46] pb-2.5 text-base font-bold', SIDES[side].title)}>Team {side}</h2>
      <ul className="mt-2.5 flex flex-col gap-1.5">
        {team.map((p) => (
          <li key={p.playerId}>
            <button
              type="button"
              aria-pressed={picked === p.name}
              onClick={() => onTap(p.name)}
              className={cn(
                'flex min-h-11 w-full cursor-pointer items-center gap-2 rounded px-3 py-1.5 font-inter-body text-sm font-semibold leading-tight',
                SIDES[side].player,
                picked === p.name && 'ring-2 ring-[#f4f9ff]',
              )}
            >
              <span className="min-w-0 [overflow-wrap:anywhere]">{p.name}</span>
              {p.mentality === 'goalkeeper' && <span className={cn('font-plex text-[10px] font-bold', SIDES[side].gk)}>GK</span>}
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
