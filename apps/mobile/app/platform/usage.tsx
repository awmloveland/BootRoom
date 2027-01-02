import type { UsageResult } from '@/lib/usageSummary'
import * as WebBrowser from 'expo-web-browser'
import { useApi } from '~/lib/useApi'
import { Button, Card, Label, Pending, Row, T } from '~/ui'
import { Page } from '~/ui/Page'

export default function Usage() {
  const { data, error: loadError, refresh } = useApi<UsageResult>('/api/app/platform/usage')
  if (!data) return <Page title="Usage" back><Pending error={loadError} onRetry={refresh} /></Page>
  if (data.status !== 'ok') return <Page title="Usage" back><T tone="muted">{`Usage is ${data.status}.`}</T></Page>

  const counts = (title: string, rows: { key: string; label: string; week: number; month: number }[]) => (
    <Card>
      <Row><T weight="bold" style={{ flex: 1 }}>{title}</T><Label>7d · 30d</Label></Row>
      {rows.map((r) => (
        <Row key={r.key}><T size={13} style={{ flex: 1 }}>{r.label}</T><T weight="mono" size={13}>{`${r.week} · ${r.month}`}</T></Row>
      ))}
    </Card>
  )

  return (
    <Page title="Usage" back>
      {counts('Events', data.rows.map((r) => ({ key: `${r.event}|${r.page}|${r.audience}|${r.kind}`, label: [r.event, r.page, r.audience, r.kind].filter(Boolean).join(' · '), week: r.week, month: r.month })))}
      {counts('Visits', data.visits.map((v) => ({ key: `${v.source}|${v.device}`, label: `${v.source || 'Direct'} · ${v.device}`, week: v.week, month: v.month })))}
      <Card>
        <T weight="bold">People per day</T>
        {data.days.map((d) => <Row key={d.date}><T style={{ flex: 1 }}>{d.date}</T><T weight="mono">{String(d.people)}</T></Row>)}
      </Card>
      <Button kind="outline" title="Open PostHog" onPress={() => WebBrowser.openBrowserAsync(data.url)} />
    </Page>
  )
}
