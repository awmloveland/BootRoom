// League settings: join requests, members and invites, and the league's details.
// Players are added and edited on the Players tab.
import type { AppLeagueSettings } from '@/lib/appTypes'
import { HH_MM, LEAGUE_BIO_MAX, LEAGUE_LOCATION_MAX, LEAGUE_NAME_MAX } from '@/lib/leagueDetails'
import { buildReviewItems, findRosterPlayer, initialPlaysAs, reviewProblem } from '@/lib/review'
import type { LeagueMember, PlayerAttribute, PlaysAs, ReviewItem } from '@/lib/types'
import { dayNameToIndex, nextOccurrenceAfterToday } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { DayTimeFields } from '~/ui/DayTimeFields'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { Button, Card, Chips, Field, Label, Notice, Pending, Row, Sheet, T } from '~/ui'
import { send } from '~/ui/share'

export default function Settings() {
  return <LeagueScreen title="League settings">{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Admins only.</T>)}</LeagueScreen>
}

/** Runs one write at a time and shows what went wrong. */
function useWrite(after: () => unknown) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  async function write(path: string, method: string, body?: unknown) {
    setBusy(true)
    setError(null)
    try {
      await api(path, method, body)
      await after()
      setBusy(false)
      return true
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      return false
    }
  }
  return { busy, error, write }
}

function Body(view: LeagueView) {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const settings = useApi<AppLeagueSettings>(`/api/app/league/${slug}/settings`)
  const [tab, setTab] = useState<'members' | 'details'>('members')

  return (
    <>
      <Chips options={[{ value: 'members', label: 'Members' }, { value: 'details', label: 'League details' }]} value={tab} onChange={setTab} />
      {tab === 'details' ? <Details {...view} />
        : settings.data ? <Members view={view} data={settings.data} reload={async () => { await settings.reload(); await view.reload() }} />
        : <Pending error={settings.error} onRetry={settings.refresh} />}
    </>
  )
}

function Members({ view, data, reload }: { view: LeagueView; data: AppLeagueSettings; reload: () => Promise<unknown> }) {
  const base = `/api/league/${view.league.id}`
  const { busy, error, write } = useWrite(reload)
  const [member, setMember] = useState<LeagueMember | null>(null)
  const [inviteError, setInviteError] = useState<string | null>(null)
  const items = buildReviewItems(data.requests, data.claims)

  async function invite(role: 'member' | 'admin') {
    setInviteError(null)
    try {
      const { link } = await api<{ link: string }>('/api/invites', 'POST', { gameId: view.league.id, role })
      await send(`Join ${view.league.name} on Craft Football: ${link}`)
    } catch (err) {
      setInviteError(errorText(err))
    }
  }

  const act = async (body: Record<string, unknown>) => {
    if (await write(`${base}/members`, 'PATCH', body)) setMember(null)
  }

  return (
    <>
      {items.length > 0 && <Label tone="amber">Waiting for you</Label>}
      {items.map((item) => (
        <Review key={item.kind === 'join' ? item.request.id : item.claim.id} item={item} roster={data.roster} base={base} reload={reload} />
      ))}
      <Row>
        <Button small title="Invite a player" style={{ flex: 1 }} onPress={() => invite('member')} />
        <Button small kind="outline" title="Invite an admin" style={{ flex: 1 }} onPress={() => invite('admin')} />
      </Row>
      <Notice tone="red">{inviteError}</Notice>
      <Label>{`${data.members.length} members`}</Label>
      {data.members.map((m) => (
        <Card key={m.user_id} label={m.display_name ?? m.email} onPress={() => setMember(m)}>
          <Row>
            <T weight="bold" style={{ flex: 1 }}>{m.display_name ?? m.email}</T>
            <Label tone={m.role === 'member' ? 'faint' : 'sky'}>{m.role}</Label>
          </Row>
          <T tone="faint" size={12}>{m.linked_player_name ? `Plays as ${m.linked_player_name}` : 'No player linked'}</T>
        </Card>
      ))}
      {member && (
        <Sheet visible title={member.display_name ?? member.email} onClose={() => setMember(null)}>
          <T tone="muted">{member.email}</T>
          {member.role !== 'creator' && (
            <>
              <Button kind="outline" title={member.role === 'admin' ? 'Make a member' : 'Make an admin'} disabled={busy}
                onPress={() => act({ action: 'set_role', user_id: member.user_id, role: member.role === 'admin' ? 'member' : 'admin' })} />
              <Button kind="danger" title="Remove from league" disabled={busy} onPress={() => Alert.alert('Remove this member?', member.email, [
                { text: 'Keep', style: 'cancel' },
                { text: 'Remove', style: 'destructive', onPress: () => act({ action: 'remove', user_id: member.user_id }) },
              ])} />
            </>
          )}
          {!member.linked_player_name && (
            <>
              <Label>Link to a player</Label>
              <Row style={{ flexWrap: 'wrap' }}>
                {data.roster.filter((p) => !p.linked_user_id).map((p) => (
                  <Button key={p.name} small kind="outline" title={p.name} disabled={busy}
                    onPress={async () => { if (await write(`${base}/player-claims/assign`, 'POST', { user_id: member.user_id, player_name: p.name })) setMember(null) }} />
                ))}
              </Row>
            </>
          )}
          <Notice tone="red">{error}</Notice>
        </Sheet>
      )}
    </>
  )
}

function Review({ item, roster, base, reload }: { item: ReviewItem; roster: PlayerAttribute[]; base: string; reload: () => Promise<unknown> }) {
  const { busy, error, write } = useWrite(reload)
  const [playsAs, setPlaysAs] = useState<PlaysAs>(() => initialPlaysAs(item))
  const person = item.kind === 'join' ? item.request : item.claim
  const name = person.display_name ?? person.email ?? 'Someone'
  const path = item.kind === 'join' ? `${base}/join-requests/${person.id}` : `${base}/player-claims/${person.id}`
  const problem = reviewProblem(playsAs, roster, person.user_id)

  return (
    <Card>
      <T weight="bold">{name}</T>
      {item.kind === 'join' && item.request.message ? <T tone="muted">{item.request.message}</T> : null}
      <Chips options={[{ value: 'existing', label: 'Existing player' }, { value: 'new', label: 'New player' }]}
        value={playsAs.mode === 'new' ? 'new' : 'existing'}
        onChange={(v) => setPlaysAs(v === 'new' ? { mode: 'new', name } : { mode: 'list' })} />
      {playsAs.mode === 'new' ? (
        <Field label="Plays as" value={playsAs.name} onChangeText={(n) => setPlaysAs({ mode: 'new', name: n })} maxLength={50} />
      ) : (
        <Row style={{ flexWrap: 'wrap' }}>
          {roster.map((p) => (
            <Button key={p.name} small title={p.name}
              kind={playsAs.mode === 'existing' && findRosterPlayer([p], playsAs.name) ? 'primary' : 'outline'}
              onPress={() => setPlaysAs({ mode: 'existing', name: p.name })} />
          ))}
        </Row>
      )}
      {problem?.kind === 'clash' && <Notice tone="amber">A player with that name already exists.</Notice>}
      {problem?.kind === 'linked' && <Notice tone="amber">That player is already linked to someone else.</Notice>}
      <Row>
        <Button small title="Approve" style={{ flex: 1 }} busy={busy} disabled={!!problem}
          onPress={() => playsAs.mode !== 'list' && write(`${path}/approve`, 'POST', { player_name: playsAs.name.trim(), create_player: playsAs.mode === 'new' })} />
        <Button small kind="danger" title="Decline" disabled={busy}
          onPress={() => write(`${path}/review`, 'POST', { action: item.kind === 'join' ? 'declined' : 'rejected' })} />
      </Row>
      <Notice tone="red">{error}</Notice>
    </Card>
  )
}

function Details({ league, weeks, reload }: LeagueView) {
  const [name, setName] = useState(league.name)
  const [location, setLocation] = useState(league.location ?? '')
  const [day, setDay] = useState(league.day ?? '')
  const [time, setTime] = useState(league.kickoff_time ?? '')
  const [bio, setBio] = useState(league.bio ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(move: { id: string; date: string } | null) {
    setBusy(true)
    setError(null)
    setSaved(false)
    try {
      const data = await api<{ slug?: string }>(`/api/league/${league.id}/details`, 'PATCH', {
        name: name.trim(), location: location.trim() || null, day: day || null, kickoff_time: time || null, bio: bio.trim() || null,
      })
      if (move) await api(`/api/league/${league.id}/weeks/${move.id}`, 'PATCH', { date: move.date })
      if (data.slug && data.slug !== league.slug) return router.replace(`/${data.slug}/settings`)
      await reload()
      setSaved(true)
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  // A new match day can carry the game already picked with it.
  function submit() {
    const scheduled = weeks.find((w) => w.status === 'scheduled' && w.id)
    const index = dayNameToIndex(day)
    if (day === league.day || !scheduled?.id || index === null || index === undefined) return save(null)
    const date = nextOccurrenceAfterToday(index)
    Alert.alert('Move the next game too?', `It is set for ${scheduled.date}. The next ${day} is ${date}.`, [
      { text: 'Keep the date', onPress: () => save(null) },
      { text: 'Move it', onPress: () => save({ id: scheduled.id!, date }) },
    ])
  }

  return (
    <>
      <Field label="League name" value={name} onChangeText={setName} maxLength={LEAGUE_NAME_MAX} />
      <Field label="Where you play" value={location} onChangeText={setLocation} maxLength={LEAGUE_LOCATION_MAX} />
      <DayTimeFields day={day} onDay={setDay} time={time} onTime={setTime} />
      <Field label="About" value={bio} onChangeText={setBio} maxLength={LEAGUE_BIO_MAX} multiline />
      <Button title="Save" busy={busy} disabled={!name.trim() || (!!time && !HH_MM.test(time))} onPress={submit} />
      {saved && <Notice tone="lime">Saved.</Notice>}
      <Notice tone="red">{error}</Notice>
    </>
  )
}
