import type { PlatformLeagueDetail } from '@/lib/appTypes'
import { formatDay, leagueStatus } from '@/lib/platform'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { Button, Card, Field, Label, Notice, Pending, Row, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function PlatformLeaguePage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data, error: loadError, refresh } = useApi<PlatformLeagueDetail>(`/api/app/platform/${id}`)
  const [confirm, setConfirm] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!data) return <Page title="League" back><Pending error={loadError} onRetry={refresh} /></Page>
  const { league } = data

  async function remove() {
    setBusy(true)
    try {
      await api(`/api/platform/leagues/${league.id}`, 'DELETE', { confirm })
      router.back()
    } catch (err) {
      setError(saveFailed(err))
      setBusy(false)
    }
  }

  return (
    <Page title={league.name} back>
      <Card>
        <T tone="muted">{`/${league.slug} · ${leagueStatus(league)}`}</T>
        <T tone="muted">{`Created ${formatDay(league.created_at)} by ${league.creator_name ?? league.creator_email ?? 'unknown'}`}</T>
        <T tone="muted">{`${league.members} members · ${league.players} players · ${league.results} results`}</T>
        <Button small kind="outline" title="Open league" onPress={() => router.push(`/${league.slug}/overview`)} />
      </Card>
      <Label>Members</Label>
      {data.members.map((m) => (
        <Row key={m.userId}><T style={{ flex: 1 }}>{m.name}</T><T tone="faint" size={12}>{`${m.role} · ${m.email ?? ''}`}</T></Row>
      ))}
      <Label>Latest weeks</Label>
      {data.weeks.map((w) => <T key={w.id} tone="muted">{`${w.date} · ${w.status}`}</T>)}
      <Card>
        <T tone="redLight" weight="bold">Delete this league</T>
        <T tone="muted">{`Type ${league.slug} to confirm. This cannot be undone.`}</T>
        <Field value={confirm} onChangeText={setConfirm} autoCapitalize="none" autoCorrect={false} />
        <Button kind="danger" title="Delete league" busy={busy} disabled={confirm !== league.slug} onPress={remove} />
        <Notice tone="redLight">{error}</Notice>
      </Card>
    </Page>
  )
}
