// A tab of a league: its title, the two header buttons, and the room the bars at the bottom take.
import { router } from 'expo-router'
import { useEffect, useRef } from 'react'
import { useAuth } from '~/providers/AuthProvider'
import { useLeague, type LeagueView } from '~/providers/LeagueProvider'
import { useNav } from '~/providers/NavProvider'
import { getInitials } from '@/lib/utils'
import { Pending } from '~/ui'
import { useBottomRoom } from '~/ui/LeagueTabBar'
import { Page, RoundButton, type PageProps } from '~/ui/Page'
import { StartLeagueBanner } from '~/ui/StartLeagueBanner'

export type { LeagueView } from '~/providers/LeagueProvider'

type Props = Pick<PageProps, 'tabs' | 'gap' | 'scrollRef' | 'back' | 'meta' | 'lead'> & {
  /** Left out on Overview, which is named after the league. */
  title?: string
  /** Whether the next game bar floats over this page for admins. */
  bar?: boolean
  /** A page with a back button may have one round button of its own. */
  action?: React.ReactNode
  children: (league: LeagueView) => React.ReactNode
}

export function LeaguePage({ title, bar = true, back, action, children, ...page }: Props) {
  const { userId } = useAuth()
  const { view, error, refreshing, refresh } = useLeague()
  const { leagues, name, reload } = useNav()
  const clearance = useBottomRoom(bar && !!view?.isAdmin)

  // A league just created or joined is not in the list yet. Asked once per league.
  const slug = view?.role ? view.league.slug : undefined
  const asked = useRef<string | null>(null)
  useEffect(() => {
    if (!userId || !slug || asked.current === slug || leagues.some((l) => l.slug === slug)) return
    asked.current = slug
    reload()
  }, [userId, slug, leagues, reload])

  const pending = view?.isAdmin ? view.pendingRequests.joinNames.length + view.pendingRequests.claimNames.length : 0
  const account = () => router.push('/account')
  const overview = title === undefined

  return (
    <Page
      // Signing in or out changes what is shown, so start again from the top.
      key={userId ?? 'signed-out'}
      {...page}
      back={back}
      title={title ?? view?.league.name ?? ''}
      onTitle={overview && userId && view ? account : undefined}
      titleLabel={view ? `${view.league.name}, switch league` : undefined}
      refreshing={refreshing}
      onRefresh={refresh}
      clearance={clearance}
      rightCount={back ? (action ? 1 : 0) : !userId ? 0 : view?.isAdmin ? 2 : 1}
      right={!back && userId ? (
        <>
          {view?.isAdmin && <RoundButton icon="settings" badge={pending} label={pending ? `League settings, ${pending} waiting` : 'League settings'} onPress={() => router.push(`/${view.league.slug}/settings`)} />}
          <RoundButton initials={getInitials(name)} label="Your account" onPress={account} />
        </>
      ) : action}
    >
      {view ? (
        <>
          {children(view)}
          {view.tier === 'public' && !back && <StartLeagueBanner />}
        </>
      ) : (
        <Pending error={error} onRetry={refresh} />
      )}
    </Page>
  )
}
