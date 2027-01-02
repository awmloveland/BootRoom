// Everything about you rather than one league: your leagues, your details, and the way out.
import type { AccountData, AppHome, HomeLeague } from '@/lib/appTypes'
import { daysAwayLabel } from '@/lib/dates'
import { ordinalSuffix } from '@/lib/standings'
import type { PlayerClaim } from '@/lib/types'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { SITE_URL } from '~/lib/env'
import { lastLeague, openLeague } from '~/lib/lastLeague'
import { signOut, useSignedInOnly } from '~/lib/session'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Avatar, Button, Chevron, color, H, Icon, type IconName, Label, ListRow, Num, Panel, Pending, radius, Row, ShareButton, T, type Tone } from '~/ui'
import { DateTile } from '~/ui/DateTile'
import { FormLetters } from '~/ui/FormDots'
import { Glow } from '~/ui/Glow'
import { Page } from '~/ui/Page'
import { PlayerPicker } from '~/ui/PlayerPicker'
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
    { icon: 'clipboard-list', title: 'Guides', go: () => router.push('/guides') },
    { icon: 'mail', title: 'Contact us', go: () => router.push('/contact') },
    { icon: 'shield', title: 'Privacy', go: () => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`) },
    ...(home.data?.platformAdmin ? [{ icon: 'radar' as const, title: 'Platform', go: () => router.push('/platform') }] : []),
  ]

  return (
    <Page title="Your account" back level refreshing={home.refreshing || account.refreshing} onRefresh={() => { home.refresh(); account.refresh() }}>
      {account.data ? (
        <ListRow card minHeight={72} left={<Avatar name={name} size={46} />} title={name} sub={account.data.email} label={`${name}, your details`} onPress={() => router.push('/account/details')} />
      ) : <Pending error={account.error} onRetry={account.refresh} />}

      {home.data ? (
        <View style={{ gap: 10 }}>
          <H size={17} style={{ marginTop: 6, marginHorizontal: 4 }}>Your leagues</H>
          {leagues.map((l) => (
            <LeagueCard key={l.id} league={l} here={l.slug === here} link={account.data && <PlayerLink leagueId={l.id} claim={account.data.claims[l.id]} reload={() => Promise.all([account.reload(), home.reload()])} />} />
          ))}
          {home.data.pending.map((l) => (
            <Panel key={l.id}>
              <ListRow line={false} minHeight={72} left={<View style={{ width: 56, alignItems: 'center' }}><Icon name="clock" size={20} tint={color.faint} /></View>}
                title={l.name} sub="An admin has to let you in." right={<Badge kind="warning">Waiting</Badge>} onPress={() => openLeague(l.slug)} />
            </Panel>
          ))}
        </View>
      ) : !account.error && home.error ? <Pending error={home.error} onRetry={home.refresh} /> : null}

      <View style={s.run}>
        <Glow spots={[{ tint: color.sky, opacity: 0.14, x: '0%', y: '0%', r: '60%' }, { tint: color.violet, opacity: 0.2, x: '100%', y: '0%', r: '60%' }]} />
        <H size={18}>Run your own game?</H>
        <T tone="muted">Fair teams, results and tables for your league.</T>
        <Button small title="Create a league" icon="plus" onPress={() => router.push('/new')} style={{ marginTop: 10 }} />
      </View>

      <Panel>
        {rows.map((r, i) => <ListRow key={r.title} line={i > 0} minHeight={52} left={<Icon name={r.icon} size={20} tint={color.sky} />} title={r.title} onPress={r.go} />)}
      </Panel>
      <Button kind="danger" title="Log out" icon="log-out" busy={leaving} onPress={() => { setLeaving(true); signOut().finally(() => setLeaving(false)) }} />
    </Page>
  )
}

const RESULT: Record<'W' | 'D' | 'L', Tone> = { W: 'skyLight', D: 'text3', L: 'redLight' }

function LeagueCard({ league, here, link }: { league: HomeLeague; here: boolean; link: React.ReactNode }) {
  const { you, nextDate } = league
  const away = nextDate ? daysAwayLabel(nextDate) : null
  return (
    <View style={s.card}>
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
            <Cell label="Your form" line><FormLetters form={you.form} size={13} /></Cell>
            <Cell label="Last game" line><Num tone={you.lastGame ? RESULT[you.lastGame.result] : 'ghost'} numberOfLines={1}>{you.lastGame?.label ?? '·'}</Num></Cell>
          </Row>
        ) : null}
      </Pressable>
      {link}
      {here && <ShareButton label={`Share ${league.name}`} onPress={() => shareLeague(league.slug, league.name)} style={{ position: 'absolute', top: 14, right: 14 }} />}
    </View>
  )
}

/** Which player you are in a league, and the way to say so. */
function PlayerLink({ leagueId, claim, reload }: { leagueId: string; claim: PlayerClaim | undefined; reload: () => Promise<unknown> }) {
  const [picking, setPicking] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const linked = claim?.status === 'approved'
  const waiting = claim?.status === 'pending'

  async function run(path: string, method: string, body?: unknown) {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${leagueId}/player-claims${path}`, method, body)
      await reload()
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  return (
    <Row gap={12} style={s.link}>
      <Icon name="user" size={18} tint={linked ? color.lime : waiting ? color.amber : color.faint} />
      <T tone={error ? 'redLight' : 'muted'} style={{ flex: 1 }}>
        {error ?? (linked ? <>You play as <T weight="medium" tone="text">{claim.admin_override_name ?? claim.player_name}</T></>
          : waiting ? 'Waiting for an admin to agree' : claim ? 'An admin said no to your last request' : 'Not linked to a player')}
      </T>
      {waiting ? <Button small kind="outline" title="Cancel" label="Cancel your request" busy={busy} onPress={() => run(`/${claim.id}`, 'DELETE')} />
        : !linked && <Button small title="Link player" busy={busy} onPress={() => setPicking(true)} />}
      {picking && <PlayerPicker leagueId={leagueId} onClose={() => setPicking(false)} onPick={(name) => { setPicking(false); run('', 'POST', { player_name: name }) }} />}
    </Row>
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
  run: { gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', padding: 16 },
  link: { minHeight: 48, borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 14, paddingVertical: 7 },
  cells: { alignItems: 'stretch', borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2 },
})
