import type { AccountData } from '@/lib/appTypes'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Alert, Linking, Platform } from 'react-native'
import { api, errorText } from '~/lib/api'
import { appleAuthorizationCode, signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID, SITE_URL } from '~/lib/env'
import { supabase } from '~/lib/supabase'
import { clearCache, useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, Field, H, Label, Notice, Pending, Row, Screen, T } from '~/ui'
import { PlayerPicker } from '~/ui/PlayerPicker'

export default function Account() {
  const { userId, user, loading } = useAuth()
  const { data, error, refresh, refreshing, reload } = useApi<AccountData>(userId ? '/api/app/account' : null)
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [picking, setPicking] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    if (data) {
      setFirst(data.firstName)
      setLast(data.lastName)
    }
  }, [data?.firstName, data?.lastName])

  useEffect(() => {
    if (!loading && !userId) router.replace('/')
  }, [loading, userId])

  async function run(action: () => Promise<unknown>, done?: string) {
    setBusy(true)
    setMessage(null)
    try {
      await action()
      await reload()
      if (done) setMessage(done)
    } catch (err) {
      setMessage(errorText(err))
    }
    setBusy(false)
  }

  async function signOut() {
    await supabase.auth.signOut()
    await clearCache()
  }

  const providers = user?.identities?.map((i) => i.provider) ?? []

  async function link(signIn: (link: boolean) => Promise<string | null>) {
    const err = await signIn(true)
    if (err) setMessage(err)
    else await supabase.auth.refreshSession()
  }

  function confirmDelete() {
    const sole = data?.soleAdminLeagues ?? []
    Alert.alert(
      'Delete account?',
      `${sole.length ? `You are the only admin of ${sole.join(', ')}. Make someone else an admin first, or nobody will be able to run it.\n\n` : ''}This permanently removes your account. It cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => run(async () => {
            let body: { appleAuthorizationCode: string } | undefined
            if (Platform.OS === 'ios' && providers.includes('apple')) {
              const code = await appleAuthorizationCode()
              if (!code) throw new Error('Confirm with Apple to delete this account.')
              body = { appleAuthorizationCode: code }
            }
            await api('/api/auth/account', 'DELETE', body)
            await AsyncStorage.clear()
            await supabase.auth.signOut({ scope: 'local' })
          }),
        },
      ],
    )
  }

  if (!data) return <Screen><Pending error={error} onRetry={reload} /></Screen>

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Card>
        <Label>Email</Label>
        <T>{data.email}</T>
      </Card>
      <Card>
        <Label>Profile</Label>
        <Row>
          <Field label="First name" value={first} onChangeText={setFirst} />
          <Field label="Last name" value={last} onChangeText={setLast} />
        </Row>
        <Button title="Save changes" busy={busy} disabled={!first.trim() || !last.trim()}
          onPress={() => run(() => api('/api/auth/profile', 'PATCH', { first_name: first.trim(), last_name: last.trim() }), 'Saved')} />
      </Card>

      {data.leagues.length > 0 && <H>Linked leagues</H>}
      {data.leagues.map((league) => {
        const claim = data.claims[league.id]
        return (
          <Card key={league.id}>
            <T weight="bold">{league.name}</T>
            <T tone="muted" size={13}>
              {!claim ? 'No player profile linked'
                : claim.status === 'pending' ? `Pending, claimed as ${claim.player_name}`
                : claim.status === 'approved' ? `Linked as ${claim.admin_override_name ?? claim.player_name}`
                : 'Claim not approved'}
            </T>
            {(!claim || claim.status === 'rejected') && <Button small title="Claim profile" onPress={() => setPicking(league.id)} />}
            {claim?.status === 'pending' && (
              <Button small kind="danger" title="Cancel claim" busy={busy}
                onPress={() => run(() => api(`/api/league/${league.id}/player-claims/${claim.id}`, 'DELETE'))} />
            )}
          </Card>
        )
      })}

      <Card>
        <Label>Sign-in methods</Label>
        <T tone="faint" size={12}>An emailed code always works.</T>
        {providers.includes('apple') ? <T>Apple connected</T>
          : Platform.OS === 'ios' ? <Button small kind="outline" title="Connect Apple" onPress={() => link(signInWithApple)} /> : null}
        {providers.includes('google') ? <T>Google connected</T>
          : GOOGLE_WEB_CLIENT_ID ? <Button small kind="outline" title="Connect Google" onPress={() => link(signInWithGoogle)} /> : null}
      </Card>

      <Notice tone="sky">{message}</Notice>
      <Button kind="quiet" title="Privacy" onPress={() => Linking.openURL(`${SITE_URL}/privacy`)} />
      <Button kind="outline" title="Sign out" onPress={signOut} />
      <Button kind="danger" title="Delete account" disabled={busy} onPress={confirmDelete} />

      {picking && (
        <PlayerPicker leagueId={picking} visible onClose={() => setPicking(null)}
          onPick={(name) => { const id = picking; setPicking(null); run(() => api(`/api/league/${id}/player-claims`, 'POST', { player_name: name })) }} />
      )}
    </Screen>
  )
}
