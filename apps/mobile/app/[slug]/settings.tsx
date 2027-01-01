// League settings: who is in the league, its players, and its details.
import type { AppLeagueSettings } from '@/lib/appTypes'
import { timeAgo } from '@/lib/dates'
import { HH_MM, LEAGUE_BIO_MAX, LEAGUE_LOCATION_MAX, LEAGUE_NAME_MAX } from '@/lib/leagueDetails'
import { buildReviewItems, findRosterPlayer, gamesLabel, initialPlaysAs, reviewProblem } from '@/lib/review'
import type { LeagueMember, Mentality, PlayerAttribute, PlaysAs, ReviewItem } from '@/lib/types'
import { dayNameToIndex, nextOccurrenceAfterToday } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Alert, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { useLeague } from '~/providers/LeagueProvider'
import { alpha, Avatar, Button, Card, Choice, color, Field, H, Icon, Label, ListRow, Notice, Panel, Pending, Row, ShareButton, T, Tabs } from '~/ui'
import { DayTimeFields } from '~/ui/DayTimeFields'
import { InviteSheet } from '~/ui/InviteSheet'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { PickSheet } from '~/ui/PickSheet'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { leagueUrl, send } from '~/ui/share'
import { Sheet } from '~/ui/Sheet'
import { Badge } from '~/ui/Widget'

type Tab = 'members' | 'players' | 'details'
const TABS: { value: Tab; label: string }[] = [
  { value: 'members', label: 'Members' }, { value: 'players', label: 'Players' }, { value: 'details', label: 'Details' },
]
const PLAYS: Record<Mentality, string> = { goalkeeper: 'GK', defensive: 'DEF', balanced: 'BAL', attacking: 'ATT' }

const memberName = (m: LeagueMember) => m.display_name ?? m.email

export default function Settings() {
  const { view } = useLeague()
  const [tab, setTab] = useState<Tab>('members')
  return (
    <LeaguePage title="League settings" back bar={false} tabs={view?.isAdmin ? <Tabs options={TABS} value={tab} onChange={setTab} /> : undefined}>
      {(league) => (league.isAdmin ? <Body view={league} tab={tab} /> : <T tone="muted" center>Only admins can change these.</T>)}
    </LeaguePage>
  )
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

interface Shared { view: LeagueView; data: AppLeagueSettings; reload: () => Promise<unknown> }

function Body({ view, tab }: { view: LeagueView; tab: Tab }) {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const settings = useApi<AppLeagueSettings>(`/api/app/league/${slug}/settings`)
  if (tab === 'details') return <Details {...view} />
  if (!settings.data) return <Pending error={settings.error} onRetry={settings.refresh} />
  const shared = { view, data: settings.data, reload: async () => { await settings.reload(); await view.reload() } }
  return tab === 'members' ? <Members {...shared} /> : <Players {...shared} />
}

// ── Members ──────────────────────────────────────────────────────────────────

function Members({ view, data, reload }: Shared) {
  const [open, setOpen] = useState<string | null>(null)
  const [inviting, setInviting] = useState<'member' | 'admin' | null>(null)
  const items = buildReviewItems(data.requests, data.claims)
  const member = data.members.find((m) => m.user_id === open)

  return (
    <>
      {items.length > 0 && (
        <Panel title={data.requests.length > 0 ? 'Wants to join' : 'Is this them?'} right={`${items.length} waiting`} style={{ borderColor: alpha(color.sky, 45) }}>
          {items.map((item, i) => (
            <Review key={item.kind === 'join' ? item.request.id : item.claim.id} item={item} line={i > 0} roster={data.roster} base={`/api/league/${view.league.id}`} reload={reload} />
          ))}
        </Panel>
      )}
      <Row>
        <Button small title="Invite a player" icon={<Icon name="user-plus" size={18} tint={color.skyInk} stroke={2.1} />} style={{ flex: 1 }} onPress={() => setInviting('member')} />
        <Button small kind="outline" title="Invite an admin" style={{ flex: 1 }} onPress={() => setInviting('admin')} />
      </Row>
      <Panel title="Members" right={`${data.members.length} joined`}>
        {data.members.map((m, i) => (
          <ListRow
            key={m.user_id}
            line={i > 0}
            left={<Avatar name={memberName(m)} size={38} />}
            title={memberName(m)}
            sub={m.linked_player_name ? `Plays as ${m.linked_player_name}` : 'Not linked to a player'}
            right={m.role === 'member' ? undefined : <Badge kind={m.role === 'creator' ? 'sky' : 'plain'}>{m.role}</Badge>}
            onPress={() => setOpen(m.user_id)}
          />
        ))}
      </Panel>
      {member && <MemberSheet key={member.user_id} member={member} view={view} data={data} reload={reload} onClose={() => setOpen(null)} />}
      {inviting && <InviteSheet league={view.league} role={inviting} onClose={() => setInviting(null)} />}
    </>
  )
}

function MemberSheet({ member, view, data, reload, onClose }: Shared & { member: LeagueMember; onClose: () => void }) {
  const base = `/api/league/${view.league.id}`
  const { busy, error, write } = useWrite(reload)
  const [picking, setPicking] = useState(false)
  const player = data.roster.find((p) => p.name === member.linked_player_name)
  const creator = member.role === 'creator'
  const free = data.roster.filter((p) => !p.linked_user_id)

  const remove = () => Alert.alert(`Remove ${memberName(member)}?`, 'They leave the league. Their past results stay.', [
    { text: 'Keep', style: 'cancel' },
    { text: 'Remove', style: 'destructive', onPress: async () => { if (await write(`${base}/members`, 'PATCH', { action: 'remove', user_id: member.user_id })) onClose() } },
  ])

  return (
    <Sheet title={memberName(member)} meta={member.display_name ? member.email : undefined} onClose={onClose}>
      {creator ? <T tone="muted">Created this league, and is always an admin.</T> : (
        <View style={{ gap: 8 }}>
          <Choice
            label="Role"
            options={[{ value: 'member', label: 'Player', disabled: busy }, { value: 'admin', label: 'Admin', disabled: busy }]}
            value={member.role}
            onChange={(role) => { if (role !== member.role) write(`${base}/members`, 'PATCH', { action: 'set_role', user_id: member.user_id, role }) }}
          />
          <T tone="muted" style={{ lineHeight: 20 }}>Admins can pick teams, enter results, track fees and change these settings.</T>
        </View>
      )}
      <View style={{ gap: 7 }}>
        <Label style={{ marginLeft: 2 }}>Plays as</Label>
        <Panel>
          {member.linked_player_name
            ? <ListRow line={false} left={<Avatar name={member.linked_player_name} size={42} />} title={member.linked_player_name} sub={player?.played === undefined ? undefined : sentence(gamesLabel(player.played))} onPress={() => setPicking(true)} />
            : <ListRow line={false} left={<Icon name="link" size={20} tint={color.sky} />} title="Link to a player" sub="So they see their own stats" onPress={() => setPicking(true)} />}
        </Panel>
      </View>
      {!creator && <Button kind="danger" title="Remove from league" busy={busy} onPress={remove} />}
      <Notice tone="redLight">{error}</Notice>
      {picking && (
        <PickSheet title="Plays as" meta={memberName(member)} people onClose={() => setPicking(false)}
          items={free.map((p) => ({ value: p.name, label: p.name, sub: sentence(gamesLabel(p.played ?? 0)) }))} empty="Every player already has an account."
          onPick={(name) => { setPicking(false); write(`${base}/player-claims/assign`, 'POST', { user_id: member.user_id, player_name: name }) }} />
      )}
    </Sheet>
  )
}

const sentence = (text: string) => text[0].toUpperCase() + text.slice(1)

function Review({ item, line, roster, base, reload }: { item: ReviewItem; line: boolean; roster: PlayerAttribute[]; base: string; reload: () => Promise<unknown> }) {
  const { busy, error, write } = useWrite(reload)
  const [playsAs, setPlaysAs] = useState<PlaysAs>(() => initialPlaysAs(item))
  const [picking, setPicking] = useState(false)
  const person = item.kind === 'join' ? item.request : item.claim
  const name = person.display_name ?? person.email ?? 'Someone'
  const path = item.kind === 'join' ? `${base}/join-requests/${person.id}` : `${base}/player-claims/${person.id}`
  const problem = reviewProblem(playsAs, roster, person.user_id)
  // A new player's name only needs typing when theirs is taken.
  const naming = playsAs.mode === 'new' && (problem !== null || playsAs.name !== name)
  const note = item.kind === 'claim' ? `Says they are ${item.claim.player_name}` : item.request.message ? `“${item.request.message}”` : null

  return (
    <View style={[{ paddingHorizontal: 16, paddingVertical: 14, gap: 12 }, line && { borderTopWidth: 1, borderColor: color.borderSoft }]}>
      <Row gap={12}>
        <Avatar name={name} />
        <View style={{ flex: 1, gap: 2 }}>
          <H header={false}>{name}</H>
          {note && <T tone="muted">{note}</T>}
        </View>
        <Label size={10}>{timeAgo(person.created_at)}</Label>
      </Row>
      <View style={{ borderWidth: 1, borderColor: color.border, borderRadius: 10, overflow: 'hidden' }}>
        <ListRow line={false} minHeight={48} onPress={() => setPicking(true)}
          title={<Row gap={8}><Label>Plays as</Label><T weight="medium" size={15} tone={playsAs.mode === 'list' ? 'sky' : 'text'} numberOfLines={1} style={{ flex: 1, textAlign: 'right' }}>{playsAs.mode === 'list' ? 'Choose a player' : playsAs.mode === 'new' ? `${playsAs.name || name} (new)` : playsAs.name}</T></Row>} />
      </View>
      {naming && <Field label="New player’s name" value={playsAs.name} onChangeText={(n) => setPlaysAs({ mode: 'new', name: n })} maxLength={50} />}
      {problem?.kind === 'clash' && <Notice tone="warning">There is already a player with that name.</Notice>}
      {problem?.kind === 'linked' && <Notice tone="warning">That player already has an account.</Notice>}
      <Row>
        <Button small kind="outline" title="Decline" disabled={busy} style={{ flex: 1 }} label={`Decline ${name}`}
          onPress={() => write(`${path}/review`, 'POST', { action: item.kind === 'join' ? 'declined' : 'rejected' })} />
        <Button small title="Approve" busy={busy} disabled={!!problem} style={{ flex: 1 }} label={`Approve ${name}`}
          onPress={() => playsAs.mode !== 'list' && write(`${path}/approve`, 'POST', { player_name: playsAs.name.trim(), create_player: playsAs.mode === 'new' })} />
      </Row>
      <Notice tone="redLight">{error}</Notice>
      {picking && (
        <PickSheet title="Who do they play as?" meta={name} people onClose={() => setPicking(false)}
          items={[
            ...(findRosterPlayer(roster, name) ? [] : [{ value: '', label: 'A new player', sub: `Adds ${name}`, left: <View style={{ width: 38, alignItems: 'center' }}><Icon name="user-plus" size={20} tint={color.sky} /></View> }]),
            ...roster.map((p) => ({ value: p.name, label: p.name, sub: p.linked_user_id && p.linked_user_id !== person.user_id ? 'Has an account' : sentence(gamesLabel(p.played ?? 0)) })),
          ]}
          onPick={(picked) => { setPlaysAs(picked ? { mode: 'existing', name: picked } : { mode: 'new', name }); setPicking(false) }} />
      )}
    </View>
  )
}

// ── Players ──────────────────────────────────────────────────────────────────

function Players({ view, data, reload }: Shared) {
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [linking, setLinking] = useState(false)
  const { busy, error, write } = useWrite(reload)
  const roster = [...data.roster].sort((a, b) => a.name.localeCompare(b.name))
  const entry = roster.find((p) => p.name === editing)
  const player = view.players.find((p) => p.name === editing)
  const unlinked = data.members.filter((m) => !m.linked_player_name)
  const close = () => { setEditing(null); setLinking(false) }

  return (
    <>
      <Card style={{ backgroundColor: alpha(color.sky, 7), borderColor: alpha(color.sky, 35), gap: 4 }}>
        <H size={15.5} tone="skyLight">These help pick fair teams</H>
        <T tone="muted" style={{ lineHeight: 20 }}>Set where each person plays, and a strength for anyone new. Only admins see this.</T>
      </Card>
      <Button kind="outline" small title="Add a player" icon={<Icon name="user-plus" size={18} tint={color.text3} stroke={2.1} />} onPress={() => setEditing('new')} />
      {roster.length > 0 && (
        <Panel>
          {roster.map((p, i) => (
            <ListRow key={p.name} line={i > 0} left={<Avatar name={p.name} size={38} />} title={p.name} sub={p.linked_user_id ? 'Has an account' : 'No account yet'}
              right={<Badge>{PLAYS[p.mentality]}</Badge>} onPress={() => setEditing(p.name)} />
          ))}
        </Panel>
      )}
      {(editing === 'new' || player) && (
        <PlayerEditor
          leagueId={view.league.id}
          player={player ?? null}
          onClose={() => { close(); reload() }}
          account={entry && (
            <View style={{ gap: 7 }}>
              <Label style={{ marginLeft: 2 }}>Account</Label>
              <Panel>
                {entry.linked_user_id
                  ? <ListRow line={false} left={<Icon name="link" size={20} tint={color.sky} />} title={entry.linked_display_name ?? 'Has an account'} sub="Sees their own stats" />
                  : <ListRow line={false} left={<Icon name="link" size={20} tint={color.sky} />} title="Link to a member" sub="So they see their own stats" onPress={busy ? undefined : () => setLinking(true)} />}
              </Panel>
              <Notice tone="redLight">{error}</Notice>
              {linking && (
                <PickSheet title="Link to a member" meta={entry.name} people items={unlinked.map((m) => ({ value: m.user_id, label: memberName(m), sub: m.display_name ? m.email : undefined }))}
                  empty="Every member is already linked to a player." onClose={() => setLinking(false)}
                  onPick={(id) => { setLinking(false); write(`/api/league/${view.league.id}/player-claims/assign`, 'POST', { user_id: id, player_name: entry.name }) }} />
              )}
            </View>
          )}
        />
      )}
    </>
  )
}

// ── Details ──────────────────────────────────────────────────────────────────

function Details({ league, weeks, share, reload }: LeagueView) {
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
      <Card style={{ gap: 14 }}>
        <Field label="League name" value={name} onChangeText={setName} maxLength={LEAGUE_NAME_MAX} />
        <Field label="Where you play" value={location} onChangeText={setLocation} maxLength={LEAGUE_LOCATION_MAX} />
        <DayTimeFields day={day} onDay={setDay} time={time} onTime={setTime} />
        <Field label="About" value={bio} onChangeText={setBio} maxLength={LEAGUE_BIO_MAX} multiline />
        <Button title="Save changes" busy={busy} disabled={!name.trim() || (!!time && !HH_MM.test(time))} onPress={submit} />
        {saved && <Notice tone="lime">Saved.</Notice>}
        <Notice tone="redLight">{error}</Notice>
      </Card>
      <Panel>
        <ListRow line={false} minHeight={72} title="Share this league" sub="Send its page to anyone"
          right={<ShareButton onPress={() => send(`${league.name} on Craft Football\n${leagueUrl(league.slug, share.leagueToken)}`)} />} />
      </Panel>
    </>
  )
}
