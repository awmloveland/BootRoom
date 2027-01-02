import type { AccountData } from '@/lib/appTypes'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useState } from 'react'
import { Alert, Platform, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { appleAuthorizationCode, signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { removeFace, savedFaces, turnOn, useFaceKind, type SavedFace } from '~/lib/auth/faceId'
import { GOOGLE_WEB_CLIENT_ID } from '~/lib/env'
import { useSignedInOnly } from '~/lib/session'
import { supabase } from '~/lib/supabase'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, H, Label, ListRow, Notice, Panel, Pending, T } from '~/ui'
import { NameForm } from '~/ui/NameForm'
import { Page } from '~/ui/Page'
import { Status } from '~/ui/Status'

export default function Details() {
  const { userId, user } = useAuth()
  const { data, error: loadError, refresh, refreshing, reload } = useApi<AccountData>(userId ? '/api/app/account' : null)
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [loginError, setLoginError] = useState<string | null>(null)
  useSignedInOnly()

  const kind = useFaceKind()
  const [faces, setFaces] = useState<SavedFace[]>([])
  const [faceBusy, setFaceBusy] = useState(false)
  const loadFaces = useCallback(() => savedFaces().then(setFaces).catch(() => {}), [])
  useEffect(() => { if (userId) loadFaces() }, [userId, loadFaces])

  const providers = user?.identities?.map((i) => i.provider) ?? []

  async function link(signIn: (link: boolean) => Promise<string | null>) {
    setLoginError(null)
    const failed = await signIn(true)
    if (failed) setLoginError(failed)
    else await supabase.auth.refreshSession()
  }

  async function changeFace(action: () => Promise<string | null>) {
    setFaceBusy(true)
    setLoginError(null)
    setLoginError(await action())
    await loadFaces()
    setFaceBusy(false)
  }

  const addFace = () => changeFace(async () => {
    const result = await turnOn(kind!)
    return result.done ? null : result.error
  })

  function confirmRemoveFace(face: SavedFace, name: string) {
    Alert.alert(`Remove ${name}?`, 'You’ll log in with an emailed code instead.', [
      { text: 'Keep it', style: 'cancel' },
      { text: 'Remove', style: 'destructive', onPress: () => changeFace(() => removeFace(face.id, faces.length === 1)) },
    ])
  }

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      let body: { appleAuthorizationCode: string } | undefined
      if (Platform.OS === 'ios' && providers.includes('apple')) {
        const code = await appleAuthorizationCode()
        if (!code) throw new Error('Confirm with Apple to delete this account.')
        body = { appleAuthorizationCode: code }
      }
      await api('/api/auth/account', 'DELETE', body)
      await AsyncStorage.clear()
      await supabase.auth.signOut({ scope: 'local' })
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  function confirmDelete() {
    const sole = data?.soleAdminLeagues ?? []
    Alert.alert(
      'Delete your account?',
      `${sole.length ? `You are the only admin of ${sole.join(', ')}. Make someone else an admin first, or nobody will be able to run it.\n\n` : ''}This permanently removes your account. It can’t be undone.`,
      [{ text: 'Keep it', style: 'cancel' }, { text: 'Delete', style: 'destructive', onPress: remove }],
    )
  }

  const provider = (name: string, key: string, available: boolean, signIn: (link: boolean) => Promise<string | null>) => {
    const on = providers.includes(key)
    if (!on && !available) return null
    return <ListRow title={name} right={on ? <Status tone="lime">Connected</Status> : <Button small kind="outline" title="Connect" label={`Connect ${name}`} onPress={() => link(signIn)} />} />
  }

  return (
    <Page title="Your details" back refreshing={refreshing} onRefresh={refresh}>
      {!data ? <Pending error={loadError} onRetry={refresh} /> : (
        <>
          <Card style={{ gap: 14 }}>
            <NameForm key={`${data.firstName} ${data.lastName}`} first={data.firstName} last={data.lastName} small title="Save changes" onSaved={async () => { await reload(); setSaved(true) }} />
            {saved && <Notice tone="lime">Saved.</Notice>}
            <View style={{ gap: 4 }}>
              <Label>Email</Label>
              <T size={16} tone="text" selectable>{data.email}</T>
              <T size={13.5} tone="muted">To change it, ask your league admin.</T>
            </View>
          </Card>
          <Panel title="How you log in">
            <ListRow line={false} title="Emailed code" sub="Always works" right={<Status tone="lime">On</Status>} />
            {faces.map((face) => {
              const name = face.name ?? kind?.name ?? 'Face or fingerprint'
              return <ListRow key={face.id} title={name} sub={`Added ${new Date(face.added).toLocaleDateString('en-GB', { day: 'numeric', month: 'long' })}`}
                right={<Button small kind="outline" title="Remove" label={`Remove ${name}`} disabled={faceBusy} onPress={() => confirmRemoveFace(face, name)} />} />
            })}
            {kind && !faces.some((face) => !face.name || face.name === kind.name) && (
              <ListRow title={kind.name} right={<Button small kind="outline" title="Turn on" label={`Turn on ${kind.name}`} busy={faceBusy} onPress={addFace} />} />
            )}
            {provider('Apple', 'apple', Platform.OS === 'ios', signInWithApple)}
            {provider('Google', 'google', !!GOOGLE_WEB_CLIENT_ID, signInWithGoogle)}
          </Panel>
          <Notice tone="redLight">{loginError}</Notice>
          <Card style={{ gap: 4 }}>
            <H>Delete your account</H>
            <T tone="muted" style={{ lineHeight: 20 }}>Removes your account and everything linked to it. This can’t be undone.</T>
            <Button kind="danger" small title="Delete account" busy={busy} onPress={confirmDelete} style={{ marginTop: 10 }} />
          </Card>
          <Notice tone="redLight">{error}</Notice>
        </>
      )}
    </Page>
  )
}
