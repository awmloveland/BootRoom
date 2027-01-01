import { MAX_JOIN_MESSAGE } from '@/lib/review'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, ApiError, errorText } from '~/lib/api'
import { alpha, Button, color, Field, Icon, Label, Row, T } from '~/ui'
import { Dialog } from '~/ui/Dialog'
import type { LeagueView } from '~/ui/LeagueScreen'
import { PlayerClaimPicker } from '~/ui/PlayerPicker'
import { Divider } from '~/ui/Widget'

/** Ask an admin to let you into the league (components/JoinRequestDialog.tsx). */
export function JoinSheet({ view, visible, onClose }: { view: LeagueView; visible: boolean; onClose: () => void }) {
  // Mounted only while open, so each request starts blank.
  return visible ? <JoinDialog view={view} onClose={onClose} /> : null
}

function JoinDialog({ view: { league, reload }, onClose }: { view: LeagueView; onClose: () => void }) {
  const [message, setMessage] = useState('')
  const [played, setPlayed] = useState<'yes' | 'no' | null>(null)
  const [player, setPlayer] = useState<string | null>(null)
  // "Yes, but I can't find my name": send without one, the admin sorts it.
  const [cantFind, setCantFind] = useState(false)
  const [busy, setBusy] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const note = message.trim()

  function choose(next: 'yes' | 'no' | null) {
    setPlayed(next)
    setPlayer(null)
    setCantFind(false)
  }

  async function submit() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${league.id}/join-requests`, 'POST', {
        message: note || null,
        player_name: played === 'yes' ? player : null,
        played_before: played === null ? null : played === 'yes',
      })
      setSent(true)
    } catch (err) {
      setError(err instanceof ApiError && err.status === 409 ? "You've already sent a request to this league."
        : err instanceof ApiError && err.status === 422 ? "Your profile isn't set up yet. Try signing out and back in."
        : errorText(err))
    }
    setBusy(false)
  }

  function done() {
    onClose()
    reload()
  }

  if (sent) {
    const playingAs = played === 'yes' ? (player ?? 'The admin will match you') : played === 'no' ? 'New player' : null
    return (
      <Dialog title="Request sent" band={false} onClose={done} footer={<Button title="Done" style={{ flex: 1 }} onPress={done} />}>
        <View style={s.tick}><Icon name="check" size={24} stroke={2.5} tint={color.lime} /></View>
        <T tone="muted" center style={{ lineHeight: 21 }}>{`The admins of ${league.name} have been told. We'll email you as soon as they decide.`}</T>
        {(playingAs || note) && (
          <View style={s.recap}>
            {playingAs && (
              <Row style={{ justifyContent: 'space-between', paddingVertical: 10 }} gap={16}>
                <Label>Playing as</Label>
                <T size={13} weight="medium" tone="text" style={{ flexShrink: 1 }}>{playingAs}</T>
              </Row>
            )}
            {playingAs && note ? <Divider /> : null}
            {note ? (
              <View style={{ paddingVertical: 10, gap: 4 }}>
                <Label>Your note</Label>
                <T size={13} tone="text3" style={{ lineHeight: 20 }}>{note}</T>
              </View>
            ) : null}
          </View>
        )}
      </Dialog>
    )
  }

  return (
    <Dialog title={`Request to join ${league.name}`} busy={busy} onClose={onClose}
      footer={<Button title="Send request" busy={busy} style={{ flex: 1 }} onPress={submit} />}>
      <T tone="muted">Your request will be reviewed by a league admin.</T>
      <View style={{ gap: 6 }}>
        <Field label="Add a note (optional)" value={message} onChangeText={setMessage} multiline maxLength={MAX_JOIN_MESSAGE} placeholder="e.g. I play on Tuesdays with the 5-a-side crew" />
        <T size={12} tone="faint">Visible to the admin when reviewing your request.</T>
      </View>
      <Divider />
      <T weight="bodyMedium" tone="text3">Have you played in this league before?</T>
      <Row style={{ alignItems: 'stretch' }}>
        <Answer title="Yes" detail="Link my player profile" on={played === 'yes'} onPress={() => choose('yes')} />
        <Answer title="No" detail="I'm new to this league" on={played === 'no'} onPress={() => choose('no')} />
      </Row>

      {played === 'yes' && (player ? (
        <Row style={[s.box, s.boxOn]}>
          <T tone="skyLight" style={{ flex: 1 }}>{player}</T>
          <Link onPress={() => setPlayer(null)}>Change</Link>
        </Row>
      ) : cantFind ? (
        <View style={[s.box, { gap: 6 }]}>
          <T size={12} tone="muted" style={{ lineHeight: 18 }}>No problem, the admin will find you or add you when they approve.</T>
          <Link onPress={() => setCantFind(false)}>Pick my name</Link>
        </View>
      ) : (
        <View style={{ gap: 8 }}>
          <T size={12} tone="muted">Select your name to link your match history to your account.</T>
          <View style={s.picker}>
            <PlayerClaimPicker leagueId={league.id} selectionOnly footer="Can't find your name?" onClaim={setPlayer} onCancel={() => choose(null)} />
            <View style={s.without}><Link onPress={() => setCantFind(true)}>Send without it</Link></View>
          </View>
        </View>
      ))}
      {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
    </Dialog>
  )
}

function Answer({ title, detail, on, onPress }: { title: string; detail: string; on: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${title}. ${detail}`} onPress={onPress} style={[s.box, { flex: 1, gap: 2 }, on && s.boxOn]}>
      <T weight="bodyMedium" tone={on ? 'skyLight' : 'text2'}>{title}</T>
      <T size={12} tone="muted">{detail}</T>
    </Pressable>
  )
}

function Link({ children, onPress }: { children: string; onPress: () => void }) {
  return <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress} style={{ alignSelf: 'flex-start' }}><T size={12} tone="sky">{children}</T></Pressable>
}

const s = StyleSheet.create({
  tick: { alignSelf: 'center', width: 48, height: 48, borderRadius: 24, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  recap: { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 12 },
  box: { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 12, paddingVertical: 10 },
  boxOn: { borderColor: alpha(color.sky, 50), backgroundColor: alpha(color.sky, 8) },
  picker: { borderWidth: 1, borderTopWidth: 0, borderColor: color.border, borderRadius: 8, overflow: 'hidden' },
  without: { backgroundColor: color.surface2, paddingHorizontal: 16, paddingBottom: 16 },
})
