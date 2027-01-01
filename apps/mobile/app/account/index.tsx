// Everything about you rather than one league: your leagues, your details, and the way out.
import type { AccountData, AppHome, HomeLeague } from '@/lib/appTypes'
import { DAY_SHORT, daysAwayLabel, parseWeekDate } from '@/lib/dates'
import { ordinalSuffix } from '@/lib/standings'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SITE_URL } from '~/lib/env'
import { lastLeague, openLeague } from '~/lib/lastLeague'
import { signOut, useSignedInOnly } from '~/lib/session'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { alpha, Avatar, Button, Chevron, color, H, Icon, type IconName, Label, ListRow, Num, Panel, Pending, radius, Row, ShareButton, T, type Tone } from '~/ui'
import { FormCircles } from '~/ui/FormDots'
import { Page } from '~/ui/Page'
import { shareLeague } from '~/ui/share'
import { Badge } from '~/ui/Widget'

export default function Account() {
  const { userId } = useAuth()
  const account = useApi<AccountData>(userId ? '/api/app/account' : null)
  const home = useApi<AppHome>(userId ? '/api/app/home' : null)
  const [here, setHere] = useState<string | null>(null)
  const [leaving, setLeaving] = useState(false)
  useSignedInOnly()
  useEffect(() => { lastLeague().then(setHere) }, [])

  const name = account.data ? `${account.data.firstName} ${account.data.lastName}`.trim() || account.data.email : ''
  // The league you came from leads.
  const leagues = [...(home.data?.leagues ?? [])].sort((a, b) => Number(b.slug === here) - Number(a.slug === here))
  const rows: { icon: IconName; title: string; go: () => void }[] = [
    { icon: 'user', title: 'Linked players', go: () => router.push('/account/players') },
    { icon: 'clipboard-list', title: 'Guides', go: () => router.push('/guides') },
    { icon: 'mail', title: 'Contact us', go: () => router.push('/contact') },
    { icon: 'shield', title: 'Privacy', go: () => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`) },
    ...(home.data?.platformAdmin ? [{ icon: 'radar' as const, title: 'Platform', go: () => router.push('/platform') }] : []),
  ]

  return (
    <Page title="Your account" back level refreshing={home.refreshing || account.refreshing} onRefresh={() => { home.refresh(); account.refresh() }}>
      {account.data ? (
        <Panel>
          <ListRow line={false} minHeight={72} left={<Avatar name={name} size={46} />} title={name} sub={account.data.email}
            right={<Button kind="link" small title="Edit" label="Edit your details" onPress={() => router.push('/account/details')} style={{ paddingHorizontal: 6 }} />} />
        </Panel>
      ) : <Pending error={account.error} onRetry={account.refresh} />}

      {home.data ? (
        <View style={{ gap: 10 }}>
          <Label size={11} accessibilityRole="header" style={{ margin: 4, marginBottom: 0 }}>Your leagues</Label>
          {leagues.map((l) => <LeagueCard key={l.id} league={l} here={l.slug === here} />)}
          {home.data.pending.map((l) => (
            <Panel key={l.id}>
              <ListRow line={false} minHeight={72} left={<View style={[s.tile, s.tileEmpty]}><Icon name="clock" size={20} tint={color.faint} /></View>}
                title={l.name} sub="An admin has to let you in." right={<Badge kind="warning">Waiting</Badge>} onPress={() => openLeague(l.slug)} />
            </Panel>
          ))}
          <Panel>
            <ListRow line={false} minHeight={60} left={<Icon name="plus" size={22} tint={color.sky} stroke={2.2} />} title="Create a league" sub="Takes a few minutes" onPress={() => router.push('/new')} />
          </Panel>
        </View>
      ) : !account.error && home.error ? <Pending error={home.error} onRetry={home.refresh} /> : null}

      <Panel>
        {rows.map((r, i) => <ListRow key={r.title} line={i > 0} minHeight={52} left={<Icon name={r.icon} size={20} tint={color.sky} />} title={r.title} onPress={r.go} />)}
        <ListRow minHeight={52} chevron={false} left={<Icon name="log-out" size={20} tint={color.muted} />} title={<H header={false} tone="muted">Log out</H>}
          onPress={leaving ? undefined : () => { setLeaving(true); signOut().finally(() => setLeaving(false)) }} />
      </Panel>
    </Page>
  )
}

function DateTile({ date, on }: { date: string | null; on: boolean }) {
  if (!date) return <View style={[s.tile, s.tileEmpty]}><Label tone="ghost">TBC</Label></View>
  const [day, month] = date.split(' ')
  return (
    <View style={[s.tile, { borderColor: on ? color.borderActive : color.border }]}>
      <Label tone={on ? 'sky' : 'muted'} maxFontSizeMultiplier={1.1}>{DAY_SHORT[parseWeekDate(date).getDay()]}</Label>
      <H header={false} size={23} maxFontSizeMultiplier={1.1}>{parseInt(day, 10)}</H>
      <Label maxFontSizeMultiplier={1.1}>{month}</Label>
    </View>
  )
}

const RESULT: Record<'W' | 'D' | 'L', Tone> = { W: 'skyLight', D: 'text3', L: 'redLight' }

function LeagueCard({ league, here }: { league: HomeLeague; here: boolean }) {
  const { you, nextDate } = league
  const away = nextDate ? daysAwayLabel(nextDate) : null
  return (
    <View style={[s.card, here && { borderColor: alpha(color.sky, 60) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${league.name}${here ? ', you’re here' : ''}`} onPress={() => openLeague(league.slug)} style={({ pressed }) => pressed && { backgroundColor: color.surface2 }}>
        <Row gap={14} style={{ padding: 14 }}>
          <DateTile date={nextDate} on={here} />
          <View style={{ flex: 1, gap: 2 }}>
            <H header={false} size={18} numberOfLines={2} style={here ? { paddingRight: 96 } : undefined}>{league.name}</H>
            <T tone="muted" numberOfLines={1} style={here ? { paddingRight: 96 } : undefined}>{league.meta?.replace(' · ', ', ') ?? (nextDate ? '' : 'No game planned yet')}</T>
            <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 6 }}>
              {here && <Badge kind="sky" dot>You’re here</Badge>}
              {league.pendingCount > 0 && <Badge kind="red">{`${league.pendingCount} waiting`}</Badge>}
              {league.team ? <Badge kind={league.team === 'A' ? 'sky' : 'violet'}>{`You’re on Team ${league.team}`}</Badge>
                : league.lineupsSet ? <Badge kind="lime">Teams are set</Badge> : !here && away ? <Badge>{away}</Badge> : null}
            </Row>
          </View>
          {!here && <Chevron />}
        </Row>
        {you ? (
          <Row gap={0} style={s.cells}>
            <Cell label={`${you.quarterLabel} table`}><Num>{you.position ? `${you.position}${ordinalSuffix(you.position)}` : '·'}</Num></Cell>
            <Cell label="Your form" line><FormCircles form={you.form} size={15} /></Cell>
            <Cell label="Last game" line><Num tone={you.lastGame ? RESULT[you.lastGame.result] : 'ghost'} numberOfLines={1}>{you.lastGame?.label ?? '·'}</Num></Cell>
          </Row>
        ) : null}
      </Pressable>
      {here && <ShareButton label={`Share ${league.name}`} onPress={() => shareLeague(league.slug, league.name)} style={{ position: 'absolute', top: 14, right: 14 }} />}
    </View>
  )
}

function Cell({ label, line, children }: { label: string; line?: boolean; children: React.ReactNode }) {
  return (
    <View style={[{ flex: 1, gap: 8, paddingHorizontal: 14, paddingVertical: 12 }, line && { borderLeftWidth: 1, borderColor: color.border }]}>
      <Label size={9.5} track={0.08} numberOfLines={1}>{label}</Label>
      {children}
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  tile: { width: 56, minHeight: 54, gap: 3, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderWidth: 1, borderRadius: 8, backgroundColor: color.surface2 },
  tileEmpty: { borderStyle: 'dashed', borderColor: color.borderStrong, backgroundColor: undefined },
  cells: { alignItems: 'stretch', borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2 },
})
