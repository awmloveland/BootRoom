import type { AppLeague } from '@/lib/appTypes'
import { dayNameToIndex } from '@/lib/dates'
import { resolveVisibilityTier, type VisibilityTier } from '@/lib/roles'
import { createContext, useContext, useMemo } from 'react'
import { useApi } from '~/lib/useApi'

type State = ReturnType<typeof useApi<AppLeague>>
/** The league with what a screen needs to know about the person looking at it. */
export type LeagueView = AppLeague & { tier: VisibilityTier; isAdmin: boolean; dayIndex: number | undefined; reload: () => Promise<void> }

const LeagueContext = createContext<(State & { view: LeagueView | null }) | null>(null)

export function LeagueProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const state = useApi<AppLeague>(`/api/app/league/${encodeURIComponent(slug)}`)
  const { data, reload } = state
  const view = useMemo<LeagueView | null>(() => {
    if (!data) return null
    const tier = resolveVisibilityTier(data.role)
    return { ...data, tier, isAdmin: tier === 'admin', dayIndex: dayNameToIndex(data.league.day) ?? undefined, reload }
  }, [data, reload])
  return <LeagueContext.Provider value={{ ...state, view }}>{children}</LeagueContext.Provider>
}

export function useLeague() {
  const state = useContext(LeagueContext)
  if (!state) throw new Error('useLeague needs LeagueProvider')
  return state
}
