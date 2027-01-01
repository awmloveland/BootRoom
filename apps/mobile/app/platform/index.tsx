// The platform admin portal. The server answers 404 to everyone else.
import type { PlatformOverview } from '@/lib/appTypes'
import { formatDay, leagueStatus, platformMilestones } from '@/lib/platform'
import { router } from 'expo-router'
import { viewOfAction } from '@/lib/viewAs'
import { useApi } from '~/lib/useApi'
import { Button, Card, Label, Notice, Pending, Row, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function Platform() {
  const { data, error: loadError, refresh } = useApi<PlatformOverview>('/api/app/platform')
  if (!data) return <Page title="Platform" back><Pending error={loadError} onRetry={refresh} /></Page>
  return (
    <Page title="Platform" back>
      <Card>
        <Label>Accounts</Label>
        <T weight="heading" tone="text" size={28}>{String(data.accounts.total)}</T>
        <T tone="muted">{`${data.accounts.week} this week · ${data.accounts.month} this month`}</T>
      </Card>
      <Card>
        <Label>{`${data.leagues.length} leagues`}</Label>
        {platformMilestones(data.leagues).map((m) => (
          <Row key={m.label}><T style={{ flex: 1 }}>{m.label}</T><T weight="mono">{String(m.count)}</T></Row>
        ))}
      </Card>
      <Button kind="outline" title="Usage" onPress={() => router.push('/platform/usage')} />
      {data.leaguesFailed && <Notice tone="redLight">The leagues could not be read.</Notice>}
      {data.leagues.map((l) => (
        <Card key={l.id} label={l.name} onPress={() => router.push(`/platform/${l.id}`)}>
          <Row><T weight="bold" style={{ flex: 1 }}>{l.name}</T><Label>{leagueStatus(l)}</Label></Row>
          <T tone="faint" size={12}>{`${l.players} players · ${l.results} results · ${l.creator_name ?? 'unknown'}`}</T>
        </Card>
      ))}
      {data.views.length > 0 && <Label>League views</Label>}
      {data.views.map((e) => (
        <T key={e.id} tone="muted" size={12}>{`${formatDay(e.created_at)} · ${e.actor_email ?? 'Someone'} viewed ${e.game_name} as ${viewOfAction(e.action)}`}</T>
      ))}
      {data.log.length > 0 && <Label>Deleted leagues</Label>}
      {data.log.map((e) => (
        <T key={e.id} tone="muted" size={12}>{`${formatDay(e.created_at)} · ${e.game_name ?? e.game_slug} · ${e.actor_email}`}</T>
      ))}
    </Page>
  )
}
