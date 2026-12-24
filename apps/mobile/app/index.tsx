import type { AppHome, HomeLeague } from '@/lib/appTypes'
import { Redirect, router, Stack } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useRef } from 'react'
import { SITE_URL } from '~/lib/env'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, H, Label, Pending, Row, Screen, T } from '~/ui'
import { FormDots } from '~/ui/FormDots'

export default function Home() {
  const { loading, userId } = useAuth()
  if (loading) return <Pending error={null} onRetry={() => {}} />
  return userId ? <Leagues /> : <Welcome />
}

function Welcome() {
  return (
    <Screen>
      <Card style={{ padding: 20, gap: 12 }}>
        <H>Run your weekly game in one place</H>
        <T tone="muted">Pick fair teams, record results, track player stats and league tables, and see who still owes for the pitch.</T>
        <Button title="Sign in or create account" onPress={() => router.push('/sign-in')} />
      </Card>
      <MoreLinks />
    </Screen>
  )
}

function Leagues() {
  const { data, error, refreshing, refresh } = useApi<AppHome>('/api/app/home')
  // With exactly one league, open it, but only once: going back must stay here.
  const opened = useRef(false)
  const only = data?.leagues.length === 1 && data.pending.length === 0 ? data.leagues[0] : null
  if (only && !opened.current) {
    opened.current = true
    return <Redirect href={`/${only.slug}/overview`} />
  }

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Stack.Screen options={{ headerRight: () => <Button small kind="quiet" title="Account" onPress={() => router.push('/account')} /> }} />
      {!data ? (
        <Pending error={error} onRetry={refresh} />
      ) : (
        <>
          <H>Your leagues</H>
          {data.leagues.map((league) => <LeagueCard key={league.id} league={league} />)}
          {data.leagues.length === 0 && data.pending.length === 0 && (
            <Card>
              <T tone="muted">You are not in a league yet. Open the link your organiser sent you.</T>
            </Card>
          )}
          {data.pending.map((league) => (
            <Card key={league.id} onPress={() => router.push(`/${league.slug}/overview`)}>
              <Label tone="amber">Request sent</Label>
              <T weight="heading" size={17} tone="text">{league.name}</T>
            </Card>
          ))}
          <Button title="Start a league" onPress={() => router.push('/new')} />
          {data.platformAdmin && <Button kind="outline" title="Platform portal" onPress={() => router.push('/platform')} />}
          <MoreLinks />
        </>
      )}
    </Screen>
  )
}

/** The parts of the site that need no league. */
function MoreLinks() {
  return (
    <>
      <Button kind="outline" title="Free team picker" onPress={() => router.push('/team-picker')} />
      <Button kind="outline" title="Organiser guides" onPress={() => router.push('/guides')} />
      <Button kind="quiet" title="Contact us" onPress={() => router.push('/contact')} />
      <Button kind="quiet" title="Privacy" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)} />
    </>
  )
}

function LeagueCard({ league }: { league: HomeLeague }) {
  return (
    <Card onPress={() => router.push(`/${league.slug}/overview`)} label={league.name}>
      <Row>
        <T weight="heading" size={18} tone="text" style={{ flex: 1 }}>{league.name}</T>
        {league.pendingCount > 0 && <Label tone="amber">{`${league.pendingCount} to review`}</Label>}
      </Row>
      {league.meta && <T tone="faint" size={13}>{league.meta}</T>}
      <Row>
        <Label>Next game</Label>
        <T>{league.nextDate ?? 'Not set'}</T>
        {league.lineupsSet && <Label tone="sky">{league.team ? `You're on Team ${league.team}` : 'Line-ups set'}</Label>}
      </Row>
      {league.you && (
        <Row>
          <T weight="medium">{league.you.position ? `#${league.you.position} in ${league.you.quarterLabel}` : `Unplaced in ${league.you.quarterLabel}`}</T>
          <FormDots form={league.you.form} />
        </Row>
      )}
      {league.you?.lastGame && <T tone="faint" size={12}>{league.you.lastGame.label}</T>}
    </Card>
  )
}
