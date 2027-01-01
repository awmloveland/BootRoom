// One league as the platform admins see it (app/platform/[id]/page.tsx).
import type { PlatformLeagueDetail } from '@/lib/appTypes'
import { formatKickoffTime } from '@/lib/dates'
import { formatDay, leagueStatus } from '@/lib/platform'
import { pluralise } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { alpha, Button, color, Field, Icon, Label, Pending, radius, Row, Screen, T } from '~/ui'
import { Dialog } from '~/ui/Dialog'
import { ResultChip } from '~/ui/MatchCard'
import { Cells, leagueCells, RuledCard, Section, StatusTag } from '~/ui/Platform'
import { Badge } from '~/ui/Widget'

const ROLE = { creator: 'Creator', admin: 'Admin', member: 'Member' }
const WEEK = { scheduled: 'Scheduled', unrecorded: 'Awaiting result', cancelled: 'Cancelled', dnf: 'DNF' }

export default function PlatformLeaguePage() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { data, error, refresh } = useApi<PlatformLeagueDetail>(`/api/app/platform/${id}`)
  const [deleting, setDeleting] = useState(false)
  if (!data) return <Pending error={error} onRetry={refresh} />
  const { league, members, weeks } = data
  const details = [
    ['Created', formatDay(league.created_at)],
    ['Creator', [league.creator_name, league.creator_email].filter(Boolean).join(' · ') || 'Creator removed'],
    ['Match day', [league.day, formatKickoffTime(league.kickoff_time)].filter(Boolean).join(' · ') || 'Not set'],
    ['Venue', league.location ?? 'Not set'],
  ]

  return (
    <Screen>
      <Row gap={10}>
        <T accessibilityRole="header" weight="heading" tone="text" size={26} numberOfLines={1} style={{ flexShrink: 1, letterSpacing: -0.9 }}>{league.name}</T>
        <StatusTag status={leagueStatus(league)} />
      </Row>
      <T size={13} tone="muted" numberOfLines={1}>{`craft-football.com/${league.slug}`}</T>
      <View style={s.card}><Cells cells={leagueCells(league)} /></View>
      <Button kind="outline" title="Open league" onPress={() => router.push(`/${league.slug}/overview`)} />

      <Section title="Details">
        <RuledCard>
          {details.map(([label, value]) => (
            <Row key={label} gap={16} style={{ justifyContent: 'space-between' }}><Label size={8.5} track={0.16}>{label}</Label><T size={13} tone="text" numberOfLines={1} style={{ flexShrink: 1 }}>{value}</T></Row>
          ))}
        </RuledCard>
      </Section>

      <Section title="Members">
        <RuledCard empty="No members.">
          {members.map((m) => (
            <Row key={m.userId} gap={12}>
              <View style={{ flex: 1, gap: 2 }}>
                <T size={13} weight="medium" tone="text" numberOfLines={1}>{m.name}</T>
                <T size={12} tone="muted" numberOfLines={1}>{`${m.email ?? 'No profile'} · joined ${formatDay(m.joinedAt)}`}</T>
              </View>
              <Badge size={8} kind={m.role === 'member' ? 'plain' : 'sky'}>{ROLE[m.role]}</Badge>
            </Row>
          ))}
        </RuledCard>
      </Section>

      <Section title="Recent weeks">
        <RuledCard empty="No weeks yet.">
          {weeks.map((w) => (
            <Row key={w.id} gap={12} style={{ justifyContent: 'space-between' }}>
              <T weight="mono" size={12} tone="text">{w.date}</T>
              {w.status === 'played' ? <ResultChip winner={w.winner} /> : <Badge size={8} kind={w.status === 'cancelled' ? 'red' : 'plain'}>{WEEK[w.status]}</Badge>}
            </Row>
          ))}
        </RuledCard>
      </Section>

      <Section title="Danger zone">
        <Row gap={16} style={[s.card, { padding: 16, borderColor: alpha(color.red, 40) }]}>
          <View style={{ flex: 1, gap: 4 }}>
            <T weight="heading" tone="text" size={15} style={{ letterSpacing: -0.3 }}>Delete this league</T>
            <T size={12} tone="muted" style={{ lineHeight: 18 }}>Removes the league and everything in it. A copy is kept in the audit log for 30 days.</T>
          </View>
          <Button small kind="danger" title="Delete" icon={<Icon name="trash-2" size={14} tint={color.red} />} onPress={() => setDeleting(true)} />
        </Row>
      </Section>
      {deleting && <DeleteLeague league={league} onClose={() => setDeleting(false)} />}
    </Screen>
  )
}

function DeleteLeague({ league, onClose }: { league: PlatformLeagueDetail['league']; onClose: () => void }) {
  const [typed, setTyped] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/platform/leagues/${league.id}`, 'DELETE', { confirm: typed })
      onClose()
      router.back()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Dialog title={`Delete ${league.name}?`} busy={busy} onClose={onClose} footer={
      <>
        <Button kind="outline" title="Cancel" disabled={busy} onPress={onClose} />
        <Button kind="danger" title="Delete league" busy={busy} disabled={typed !== league.slug} onPress={remove} />
      </>
    }>
      <T size={13} tone="muted" style={{ lineHeight: 20 }}>
        {`This removes ${pluralise(league.members, 'member')}, ${pluralise(league.players, 'player')} and ${pluralise(league.results, 'result')}. Members keep their accounts and nobody is emailed.`}
      </T>
      <T size={12} tone="muted">Type <T weight="mono" size={12} tone="text">{league.slug}</T> to confirm</T>
      <Field accessibilityLabel="League address" value={typed} onChangeText={setTyped} autoCapitalize="none" autoCorrect={false} />
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
    </Dialog>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
})
