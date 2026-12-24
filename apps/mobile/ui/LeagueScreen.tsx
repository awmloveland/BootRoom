import type { AppLeague } from '@/lib/appTypes'
import { resolveVisibilityTier, type VisibilityTier } from '@/lib/roles'
import { dayNameToIndex } from '@/lib/dates'
import { useLeague } from '~/providers/LeagueProvider'
import { Pending, Screen } from '~/ui'

export type LeagueView = AppLeague & { tier: VisibilityTier; isAdmin: boolean; dayIndex: number | undefined; reload: () => Promise<void> }

/** A league tab: waits for the league, then hands it to the screen. */
export function LeagueScreen({ children, footer }: { children: (league: LeagueView) => React.ReactNode; footer?: React.ReactNode }) {
  const { data, error, refreshing, refresh, reload } = useLeague()
  const tier = resolveVisibilityTier(data?.role ?? null)
  return (
    <Screen refreshing={refreshing} onRefresh={refresh} footer={footer}>
      {data ? (
        children({ ...data, tier, isAdmin: tier === 'admin', dayIndex: dayNameToIndex(data.league.day) ?? undefined, reload })
      ) : (
        <Pending error={error} onRetry={refresh} />
      )}
    </Screen>
  )
}
