import type { AppLeague } from '@/lib/appTypes'
import { useLocalSearchParams } from 'expo-router'
import { openNewLeague } from '~/lib/lastLeague'
import { useApi } from '~/lib/useApi'
import { Button, Card, Pending, T } from '~/ui'
import { Page } from '~/ui/Page'
import { leagueUrl, send } from '~/ui/share'

export default function NewLive() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  if (!league.data) return <Page title="Your league is live" close back={() => openNewLeague(slug)}><Pending error={league.error} onRetry={league.refresh} /></Page>
  const { name } = league.data.league

  return (
    <Page title={`${name} is live`} close back={() => openNewLeague(slug)}>
      <Card>
        <T tone="muted">Send the link to your players. They can see line-ups and results, and ask to join.</T>
        <Button title="Share the league" onPress={() => send(`${name} is on Craft Football: ${leagueUrl(slug, league.data!.share.leagueToken)}`)} />
      </Card>
      <Button kind="outline" title="Go to the league" onPress={() => openNewLeague(slug)} />
    </Page>
  )
}
