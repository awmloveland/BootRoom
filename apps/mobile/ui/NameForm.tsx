import { useState } from 'react'
import { View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { supabase } from '~/lib/supabase'
import { useAuth } from '~/providers/AuthProvider'
import { useNav } from '~/providers/NavProvider'
import { Button, Field, Notice, Row } from '~/ui'

/** First and last name, saved to the account. */
export function NameForm({ first: startFirst = '', last: startLast = '', title, fresh, small, onSaved }: {
  first?: string; last?: string; title: string
  /** Replaces the name a new account got from its email address, which other members see. */
  fresh?: boolean
  /** For inside a card. */
  small?: boolean; onSaved: () => unknown
}) {
  const { userId } = useAuth()
  const { reload } = useNav()
  const [first, setFirst] = useState(startFirst)
  const [last, setLast] = useState(startLast)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await api('/api/auth/profile', 'PATCH', { first_name: first.trim(), last_name: last.trim() })
      if (fresh) await supabase.from('profiles').update({ display_name: `${first.trim()} ${last.trim()}` }).eq('id', userId)
      reload()
      await onSaved()
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  return (
    <>
      <Row gap={10}>
        <View style={{ flex: 1 }}><Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" maxLength={40} /></View>
        <View style={{ flex: 1 }}><Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" maxLength={40} /></View>
      </Row>
      <Button small={small} title={title} busy={busy} disabled={!first.trim() || !last.trim() || (first === startFirst && last === startLast)} onPress={save} />
      <Notice tone="redLight">{error}</Notice>
    </>
  )
}
