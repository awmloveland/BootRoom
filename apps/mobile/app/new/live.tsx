import type { AppLeague } from '@/lib/appTypes'
import { router, useLocalSearchParams } from 'expo-router'
import { useApi } from '~/lib/useApi'
import { Button, Card, Pending, Screen, T } from '~/ui'
import { leagueUrl, send } from '~/ui/share'

export default function NewLive() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  if (!league.data) return <Pending error={league.error} onRetry={league.refresh} />
  const { name } = league.data.league

  return (
    <Screen>
      <Card>
        <T weight="heading" size={24} tone="text">{`${name} is live`}</T>
        <T tone="muted">Send the link to your players. They can see line-ups and results, and ask to join.</T>
        <Button title="Share the league" onPress={() => send(`${name} is on Craft Football: ${leagueUrl(slug, league.data!.share.leagueToken)}`)} />
      </Card>
      <Button kind="outline" title="Go to the league" onPress={() => router.replace(`/${slug}/overview`)} />
    </Screen>
  )
}
