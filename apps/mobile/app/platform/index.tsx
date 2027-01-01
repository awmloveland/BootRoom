// The platform admin portal (app/platform/page.tsx). The server answers 404 to everyone else.
import type { PlatformOverview } from '@/lib/appTypes'
import { countSince, formatDay, formatDayTime, leagueStatus, platformMilestones } from '@/lib/platform'
import { viewOfAction } from '@/lib/viewAs'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { useApi } from '~/lib/useApi'
import { color, Icon, Label, Pending, radius, Row, Screen, T } from '~/ui'
import { Warning } from '~/ui/controls'
import { Bar, Cells, leagueCells, PlatformHeader, RuledCard, Section, StatusTag } from '~/ui/Platform'

export default function Platform() {
  const { data, error, refresh, refreshing } = useApi<PlatformOverview>('/api/app/platform')
  if (!data) return <Pending error={error} onRetry={refresh} />
  const { leagues, leaguesFailed, accounts, log, views } = data
  const created = leagues.map((l) => l.created_at)
  const statuses = leagues.map((l) => leagueStatus(l))

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PlatformHeader active="overview" />
      {leaguesFailed && <Warning>Could not load the leagues. Check that the platform migration has been applied.</Warning>}
      <Row gap={10} style={{ alignItems: 'stretch' }}>
        <Total label="Leagues" value={leagues.length} week={countSince(created, 7)} month={countSince(created, 30)} />
        <Total label="Accounts" value={accounts.total} week={accounts.week} month={accounts.month} />
      </Row>
      <View style={s.card}>
        <Cells cells={(['Active', 'Stalled', 'Not started'] as const).map((status) => ({ label: status, value: statuses.filter((v) => v === status).length }))} />
      </View>

      <Section title="Milestones">
        <RuledCard>
          {platformMilestones(leagues).map((m) => (
            <Row key={m.label} gap={12}>
              <T size={13} tone="text" style={{ width: 150 }}>{m.label}</T>
              <Bar value={m.count} of={Math.max(leagues.length, 1)} height={6} tint={color.sky} />
              <T weight="mono" size={12} tone="text" style={{ minWidth: 24, textAlign: 'right' }}>{String(m.count)}</T>
            </Row>
          ))}
        </RuledCard>
      </Section>

      <Section title="Leagues">
        {leagues.length === 0 && <RuledCard empty="No leagues yet.">{[]}</RuledCard>}
        {leagues.map((l, i) => (
          <Pressable key={l.id} accessibilityRole="button" accessibilityLabel={`${l.name}, ${statuses[i]}`} onPress={() => router.push(`/platform/${l.id}`)} style={({ pressed }) => [s.card, pressed && { borderColor: color.sky }]}>
            <Row gap={12} style={{ padding: 14 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Row>
                  <T weight="heading" tone="text" size={16} numberOfLines={1} style={{ flexShrink: 1, letterSpacing: -0.3 }}>{l.name}</T>
                  <StatusTag status={statuses[i]} />
                </Row>
                <T size={12} tone="muted" numberOfLines={1}>{`/${l.slug} · ${l.creator_name ?? l.creator_email ?? 'Creator removed'} · ${formatDay(l.created_at)}`}</T>
              </View>
              <Icon name="chevron-right" size={16} tint={color.faint} />
            </Row>
            <View style={s.foot}><Cells cells={leagueCells(l)} /></View>
          </Pressable>
        ))}
      </Section>

      <Section title="Leagues viewed">
        <RuledCard empty="Nothing yet.">
          {views.map((e) => <T key={e.id} size={13} tone="muted" style={{ lineHeight: 19 }}>{`${e.actor_email ?? 'Someone'} viewed ${e.game_name} as ${viewOfAction(e.action)} · ${formatDayTime(e.created_at)}`}</T>)}
        </RuledCard>
      </Section>
      <Section title="Audit log">
        <RuledCard empty="Nothing yet.">
          {log.map((e) => <T key={e.id} size={13} tone="muted" style={{ lineHeight: 19 }}>{`${e.actor_email ?? 'Someone'} deleted ${e.game_name} (/${e.game_slug}) · ${formatDay(e.created_at)}`}</T>)}
        </RuledCard>
      </Section>
    </Screen>
  )
}

function Total({ label, value, week, month }: { label: string; value: number; week: number; month: number }) {
  const up = (n: number) => <T weight="mono" size={10} tone="lime">{`+${n}`}</T>
  return (
    <View style={[s.card, { flex: 1, padding: 16 }]}>
      <Label size={8.5} track={0.16}>{label}</Label>
      <T weight="heading" tone="text" size={32} style={{ letterSpacing: -1.1, marginTop: 6 }}>{String(value)}</T>
      <T weight="mono" size={10} tone="muted" style={{ marginTop: 6, lineHeight: 16 }}>{up(week)} in 7 days · {up(month)} in 30 days</T>
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  foot: { borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2 },
})
