import type { Mentality, Strength } from '@/lib/types'
import { DRAFT_KEY } from './useSessionState'

/** Shares the setup drafts' prefix, so signing out clears it with them. */
const SQUAD_KEY = 'new-league:squad'

export interface SquadPlayer {
  name: string
  strength: Strength
  mentality: Mentality
}

/** Keeps the free team picker's players in this tab for Who plays to pick up. */
export function handOverSquad(players: SquadPlayer[]) {
  try {
    sessionStorage.setItem(SQUAD_KEY, JSON.stringify(players))
    // Answers for a league that already exists would send the squad into that one.
    if (JSON.parse(sessionStorage.getItem(DRAFT_KEY) ?? 'null')?.created) sessionStorage.removeItem(DRAFT_KEY)
  } catch {
    // storage unavailable: setup starts with an empty list
  }
}

/** The squad handed over, once: a second league in this tab starts empty. */
export function takeSquad(): SquadPlayer[] | null {
  try {
    const raw = sessionStorage.getItem(SQUAD_KEY)
    sessionStorage.removeItem(SQUAD_KEY)
    return raw ? (JSON.parse(raw) as SquadPlayer[]) : null
  } catch {
    return null
  }
}
