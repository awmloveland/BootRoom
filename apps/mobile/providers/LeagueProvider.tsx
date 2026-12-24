import type { AppLeague } from '@/lib/appTypes'
import { createContext, useContext } from 'react'
import { useApi } from '~/lib/useApi'

type State = ReturnType<typeof useApi<AppLeague>>
const LeagueContext = createContext<State | null>(null)

export function LeagueProvider({ slug, children }: { slug: string; children: React.ReactNode }) {
  const state = useApi<AppLeague>(`/api/app/league/${encodeURIComponent(slug)}`)
  return <LeagueContext.Provider value={state}>{children}</LeagueContext.Provider>
}

export function useLeague(): State {
  const state = useContext(LeagueContext)
  if (!state) throw new Error('useLeague needs LeagueProvider')
  return state
}
