// The link that lets someone into the league. Each one works once, so opening
// this again shows the link already made rather than replacing it.
import * as Clipboard from 'expo-clipboard'
import { useCallback, useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { SITE_URL } from '~/lib/env'
import { supabase } from '~/lib/supabase'
import { Button, color, Label, Notice, Pending, radius, Row, ShareButton, T, Tabs } from '~/ui'
import { send } from '~/ui/share'
import { Sheet } from '~/ui/Sheet'

type Role = 'member' | 'admin'
interface Invite { link: string; expiresAt: string }

const longDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })

async function unusedInvite(gameId: string, role: Role): Promise<Invite | null> {
  const { data } = await supabase.from('game_invites').select('token, expires_at')
    .eq('game_id', gameId).eq('email', '*').eq('role', role).gt('expires_at', new Date().toISOString()).maybeSingle()
  return data ? { link: `${SITE_URL}/invite?token=${data.token}`, expiresAt: data.expires_at } : null
}

export function InviteSheet({ league, role: first, onClose }: { league: { id: string; name: string }; role: Role; onClose: () => void }) {
  const [role, setRole] = useState<Role>(first)
  const [invites, setInvites] = useState<Partial<Record<Role, Invite>>>({})
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const invite = invites[role]

  const load = useCallback(async (as: Role, fresh: boolean) => {
    setError(null)
    setBusy(true)
    try {
      const found = (!fresh && await unusedInvite(league.id, as)) || await api<Invite>('/api/invites', 'POST', { gameId: league.id, role: as })
      setInvites((all) => ({ ...all, [as]: found }))
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }, [league.id])

  const missing = !invite
  useEffect(() => {
    setCopied(false)
    if (missing) load(role, false)
  }, [role, missing, load])

  return (
    <Sheet title="Invite people" meta="Each link lets one person in." onClose={onClose}>
      <View style={{ marginHorizontal: -16 }}>
        <Tabs options={[{ value: 'member', label: 'As a player' }, { value: 'admin', label: 'As an admin' }]} value={role} onChange={setRole} />
      </View>
      {!invite ? <Pending error={error} onRetry={() => load(role, false)} /> : (
        <>
          <View style={{ gap: 7 }}>
            <Label style={{ marginLeft: 2 }}>Invite link</Label>
            <View style={s.link}><T size={16} tone="text" selectable numberOfLines={1} ellipsizeMode="tail">{invite.link.replace(/^https?:\/\//, '')}</T></View>
            <T size={14} tone="muted" style={{ marginLeft: 2 }}>{`Joins as ${role === 'admin' ? 'an admin' : 'a player'}. Expires ${longDate(invite.expiresAt)}.`}</T>
          </View>
          <Row>
            <Button kind="outline" title={copied ? 'Copied' : 'Copy'} style={{ flex: 2 }} onPress={async () => { await Clipboard.setStringAsync(invite.link); setCopied(true) }} />
            <ShareButton kind="primary" small={false} title="Share link" style={{ flex: 3 }} onPress={() => send(`Join ${league.name} on Craft Football: ${invite.link}`)} />
          </Row>
          <View style={{ gap: 2 }}>
            <Button kind="link" small title="Make a new link" busy={busy} onPress={() => load(role, true)} />
            <T size={14} tone="muted" center>The old one stops working.</T>
          </View>
          <Notice tone="redLight">{error}</Notice>
        </>
      )}
    </Sheet>
  )
}

const s = StyleSheet.create({
  link: { minHeight: 48, justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 14 },
})
