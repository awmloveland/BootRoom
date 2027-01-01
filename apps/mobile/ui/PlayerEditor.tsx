// Add a player, name a guest, or edit, link, rename and delete a player
// (components/NewPlayerForm.tsx, NameGuestModal.tsx, EditPlayerModal.tsx).
import { validateNameGuestInput } from '@/lib/guestName'
import type { LeagueMember, Mentality, PlayerAttribute, Strength, Week } from '@/lib/types'
import { useCallback, useEffect, useState } from 'react'
import { View } from 'react-native'
import { api, ApiError, errorText } from '~/lib/api'
import { Button, color, Field, Pending, T } from '~/ui'
import { Group, MentalityControl, PickList, PlayerPill, StrengthPills } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'
import { Badge } from '~/ui/Widget'

/** Read from the server each time, never the saved copy: an old value here could be written back. */
function useFresh<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null)
  const [error, setError] = useState<string | null>(null)
  const reload = useCallback(async () => {
    if (!path) return
    setError(null)
    try {
      setData(await api<T>(path))
    } catch (err) {
      setError(errorText(err))
    }
  }, [path])
  useEffect(() => { reload() }, [reload])
  return { data, error, reload }
}

/** Strength stops feeding Auto-Pick once a player has this many games. */
export const STRENGTH_GAMES = 10

export interface NewPlayer { name: string; strength: Strength; mentality: Mentality }

/** Name, strength and mentality for someone new. Stays open if `onSubmit` fails. */
export function NewPlayerDialog({ title, intro, nameHint, existing, lineup = [], cancel = 'Cancel', onCancel, onSubmit, onClose }: {
  title: string; intro?: string; nameHint?: string
  existing: string[]
  /** Guests and new players already in this line-up. */
  lineup?: string[]
  cancel?: string; onCancel?: () => void; onSubmit: (player: NewPlayer) => Promise<void> | void; onClose: () => void
}) {
  const [name, setName] = useState('')
  const [strength, setStrength] = useState<Strength>('average')
  const [mentality, setMentality] = useState<Mentality>('balanced')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const trimmed = name.trim()

  async function submit() {
    if (lineup.some((n) => n.toLowerCase() === trimmed.toLowerCase())) return setError(`A player named "${trimmed}" is already in this lineup.`)
    const invalid = validateNameGuestInput(trimmed, existing)
    if (invalid) return setError(invalid)
    setBusy(true)
    setError(null)
    try {
      await onSubmit({ name: trimmed, strength, mentality })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  return (
    <Dialog title={title} busy={busy} onClose={onClose} footer={
      <>
        <Button kind="outline" title={cancel} disabled={busy} onPress={onCancel ?? onClose} />
        <Button title="Add player" busy={busy} disabled={!trimmed} onPress={submit} />
      </>
    }>
      {intro ? <T size={12} tone="muted">{intro}</T> : null}
      <View style={{ gap: 6 }}>
        <Field label="Player name" placeholder="Full name" value={name} onChangeText={(v) => { setName(v); setError(null) }} maxLength={50} autoCorrect={false} />
        {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
        {nameHint ? <T size={11} tone="faint">{nameHint}</T> : null}
      </View>
      <Group label="Strength" hint="Defaults to Average. Change only if you know this player.">
        <StrengthPills value={strength} onChange={setStrength} disabled={busy} />
      </Group>
      <Group label="Mentality" hint="GK = dedicated goalkeeper, plays in goal every game.">
        <MentalityControl value={mentality} onChange={setMentality} disabled={busy} />
      </Group>
    </Dialog>
  )
}

/** Replace "Dave +1" on a played week with a real player. */
export function NameGuest({ leagueId, week, guest, existing, onClose }:
  { leagueId: string; week: Week; guest: string; existing: string[]; onClose: () => void }) {
  async function submit({ name, strength, mentality }: NewPlayer) {
    try {
      await api(`/api/league/${leagueId}/guests/name`, 'POST', { weekId: week.id, oldName: guest, newName: name, mentality, strength })
    } catch (err) {
      const status = err instanceof ApiError ? err.status : 0
      if (status === 409) throw new Error('A player with this name already exists.')
      if (status === 404) throw new Error('This guest entry is no longer on the match.')
      throw err
    }
    onClose()
  }
  return <NewPlayerDialog title={`Name ${guest}`} intro="Replace this guest entry with a real player for this match." existing={existing} onSubmit={submit} onClose={onClose} />
}

/** `name` is the player to edit, or null to add one. */
export function PlayerEditor({ leagueId, name, existing, onClose }: { leagueId: string; name: string | null; existing: string[]; onClose: () => void }) {
  const roster = useFresh<PlayerAttribute[]>(name ? `/api/league/${leagueId}/players` : null)
  const player = roster.data?.find((p) => p.name === name)

  if (!name) {
    return (
      <NewPlayerDialog title="Add player" existing={existing} onClose={onClose} onSubmit={async (p) => {
        await api(`/api/league/${leagueId}/players`, 'POST', p)
        onClose()
      }} />
    )
  }
  if (!player) {
    return (
      <Dialog title="Edit player" onClose={onClose}>
        {roster.data && !roster.error ? <T size={14} tone="muted">This player isn't on the roster any more.</T> : <Pending error={roster.error} onRetry={roster.reload} />}
      </Dialog>
    )
  }
  return <EditPlayer leagueId={leagueId} player={player} roster={roster.data ?? []} reload={roster.reload} onClose={onClose} />
}

function EditPlayer({ leagueId, player, roster, reload, onClose }:
  { leagueId: string; player: PlayerAttribute; roster: PlayerAttribute[]; reload: () => Promise<void>; onClose: () => void }) {
  const [name, setName] = useState(player.name)
  const [strength, setStrength] = useState<Strength | null>(player.strength)
  const [mentality, setMentality] = useState<Mentality>(player.mentality)
  const [link, setLink] = useState<{ userId: string; name: string } | null>(null)
  const [picking, setPicking] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const gamesLeft = STRENGTH_GAMES - (player.played ?? 0)
  const trimmed = name.trim()
  const renamed = trimmed !== player.name
  const taken = renamed && roster.some((p) => p.name !== player.name && p.name.toLowerCase() === trimmed.toLowerCase())
  const strengthChanged = gamesLeft > 0 && strength !== null && strength !== player.strength
  const mentalityChanged = mentality !== player.mentality
  const linkedName = link?.name ?? player.linked_display_name
  const url = `/api/league/${leagueId}/players/${encodeURIComponent(player.name)}`

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      onClose()
    } catch (err) {
      setError(errorText(err))
      // An earlier step may have been saved: compare against what the server now holds.
      await reload()
      setBusy(false)
    }
  }

  const save = () => run(async () => {
    if (strengthChanged || mentalityChanged) {
      await api(url, 'PATCH', { ...(strengthChanged && { strength }), ...(mentalityChanged && { mentality }) })
    }
    if (link) {
      await api(`/api/league/${leagueId}/player-claims/assign`, 'POST', { user_id: link.userId, player_name: player.name })
      setLink(null)
    }
    // Renamed last: the steps above are addressed by the old name.
    if (renamed) await api(`${url}/rename`, 'PATCH', { new_name: trimmed })
  })

  if (deleting) {
    return (
      <Dialog band={false} title={`Delete ${player.name}?`} busy={busy} onClose={onClose} footer={
        <>
          <Button kind="outline" title="Cancel" disabled={busy} onPress={() => { setDeleting(false); setError(null) }} />
          <Button kind="danger" title="Delete player" busy={busy} onPress={() => run(async () => { await api(url, 'DELETE') })} />
        </>
      }>
        <T size={13} tone="muted" style={{ lineHeight: 20 }}>
          They'll be removed from the roster, the Players tab and the team builder. Past match line-ups keep their name.
          {player.linked_display_name ? <> <T size={13} weight="medium" tone="text">{player.linked_display_name}</T> will be unlinked.</> : null}
          {" This can't be undone."}
        </T>
        {error ? <T size={12} tone="red">{error}</T> : null}
      </Dialog>
    )
  }

  return (
    <Dialog title="Edit player" busy={busy} onClose={onClose} footer={
      <>
        <Button kind="danger" title="Delete" disabled={busy} onPress={() => { setDeleting(true); setError(null) }} />
        <View style={{ flexGrow: 1 }} />
        <Button kind="outline" title="Cancel" disabled={busy} onPress={onClose} />
        <Button title="Save" busy={busy} disabled={!(renamed || strengthChanged || mentalityChanged || link) || !trimmed || taken} onPress={save} />
      </>
    }>
      <View style={{ gap: 6 }}>
        <Field label="Name" value={name} onChangeText={setName} maxLength={50} editable={!busy} autoCorrect={false} />
        {taken && <T size={12} tone="red">Another player already has that name</T>}
      </View>
      {gamesLeft > 0 && (
        <Group label="Strength" aside={`no longer used after ${gamesLeft} more ${gamesLeft === 1 ? 'game' : 'games'}`}>
          <StrengthPills value={strength} onChange={setStrength} disabled={busy} />
        </Group>
      )}
      <Group label="Mentality"><MentalityControl value={mentality} onChange={setMentality} disabled={busy} /></Group>
      <Group label="Member link">
        {linkedName ? <Badge kind="lime" dot style={{ alignSelf: 'flex-start' }}>{linkedName}</Badge>
          : picking ? <MemberPicker leagueId={leagueId} onCancel={() => setPicking(false)} onPick={(userId, label) => { setLink({ userId, name: label }); setPicking(false) }} />
          : <View style={{ flexDirection: 'row' }}><PlayerPill dashed name="+ Link member" onPress={() => setPicking(true)} /></View>}
      </Group>
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
    </Dialog>
  )
}

/** The league's members who have no player yet (components/MemberLinkPicker.tsx). */
export function MemberPicker({ leagueId, onPick, onCancel }: { leagueId: string; onPick: (userId: string, name: string) => void; onCancel: () => void }) {
  const { data, error, reload } = useFresh<LeagueMember[]>(`/api/league/${leagueId}/members`)
  const [search, setSearch] = useState('')
  const free = (data ?? []).filter((m) => !m.linked_player_name).map((m) => ({ value: m.user_id, label: m.display_name || m.email }))
  const shown = free.filter((m) => m.label.toLowerCase().includes(search.toLowerCase()))
  return (
    <View style={{ gap: 12, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, padding: 12 }}>
      <Field placeholder="Search members…" value={search} onChangeText={setSearch} autoCorrect={false} style={{ backgroundColor: color.surface }} />
      {!data ? <Pending error={error} onRetry={reload} />
        : shown.length > 0 ? <PickList options={shown} onPick={(id) => onPick(id, free.find((m) => m.value === id)!.label)} />
        : <T size={13} tone="faint">{search ? 'No members match that search.' : 'All members are already linked to a player.'}</T>}
      <Button small kind="outline" title="Cancel" style={{ alignSelf: 'flex-start' }} onPress={onCancel} />
      <T size={12} tone="faint">Only members without a linked player are shown.</T>
    </View>
  )
}
