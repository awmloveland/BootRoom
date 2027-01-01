import type { AppLeague } from '@/lib/appTypes'
import { resolveVisibilityTier, type VisibilityTier } from '@/lib/roles'
import { dayNameToIndex } from '@/lib/dates'
import { View } from 'react-native'
import { useAuth } from '~/providers/AuthProvider'
import { useLeague } from '~/providers/LeagueProvider'
import { Pending, Screen, type ScrollHandle } from '~/ui'
import { AppHeader } from '~/ui/AppHeader'
import { ClaimBanner, LeagueHeader, StartLeagueBanner, SubpageHeader } from '~/ui/LeagueHeader'

export type LeagueView = AppLeague & { tier: VisibilityTier; isAdmin: boolean; dayIndex: number | undefined; reload: () => Promise<void> }

/**
 * A league tab: waits for the league, then hands it to the screen. Pass `title`
 * for a page reached from More, which gets its own heading and a way back.
 */
export function LeagueScreen({ children, footer, title, claimBanner, scrollRef }: {
  children: (league: LeagueView) => React.ReactNode; footer?: React.ReactNode; title?: string
  /** Invite members to link their player, on the tabs where the website does. */
  claimBanner?: boolean
  scrollRef?: React.Ref<ScrollHandle>
}) {
  const { userId } = useAuth()
  const { data, error, refreshing, refresh, reload } = useLeague()
  const tier = resolveVisibilityTier(data?.role ?? null)
  const view: LeagueView | null = data && { ...data, tier, isAdmin: tier === 'admin', dayIndex: dayNameToIndex(data.league.day) ?? undefined, reload }
  return (
    <View style={{ flex: 1 }}>
      <AppHeader slug={data?.league.slug} />
      {/* Signing in or out changes what is shown, so start again from the top. */}
      <Screen key={userId ?? 'signed-out'} keyboardOffset={0} scrollRef={scrollRef} refreshing={refreshing} onRefresh={refresh} footer={footer}>
        {view ? (
          <>
            {title ? <SubpageHeader title={title} league={view.league} /> : <LeagueHeader {...view} />}
            {claimBanner && <ClaimBanner {...view} />}
            {children(view)}
            {tier === 'public' && <StartLeagueBanner />}
          </>
        ) : (
          <Pending error={error} onRetry={refresh} />
        )}
      </Screen>
    </View>
  )
}
