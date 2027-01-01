// Your account: name, sign-in methods, linked leagues (components/AccountSettings.tsx).
import type { AccountData } from '@/lib/appTypes'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { appleAuthorizationCode, signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID, SITE_URL } from '~/lib/env'
import { supabase } from '~/lib/supabase'
import { clearCache, useApi } from '~/lib/useApi'
import { useWrite } from '~/lib/useWrite'
import { useAuth } from '~/providers/AuthProvider'
import { alpha, Button, color, Field, H, Icon, Pending, radius, Row, Screen, T } from '~/ui'
import { PlayerClaimPicker } from '~/ui/PlayerPicker'

type League = AccountData['leagues'][number]
type Claim = AccountData['claims'][string]

export default function Account() {
  const { userId, loading } = useAuth()
  const { data, error, refresh, refreshing, reload } = useApi<AccountData>(userId ? '/api/app/account' : null)

  useEffect(() => {
    if (!loading && !userId) router.replace('/')
  }, [loading, userId])

  async function signOut() {
    await supabase.auth.signOut()
    await clearCache()
  }

  if (!data) return <Screen><Pending error={error} onRetry={reload} /></Screen>

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Section title="Account info">
        <View style={s.line}>
          <Row gap={16} style={{ justifyContent: 'space-between' }}>
            <T size={12} tone="faint">Email</T>
            <T tone="text3" style={{ flexShrink: 1 }}>{data.email}</T>
          </Row>
          <T size={12} tone="ghost" style={{ marginTop: 4 }}>To change your email, contact your league admin.</T>
        </View>
        {data.createdAt ? (
          <Row style={[s.line, s.rule, { justifyContent: 'space-between' }]}>
            <T size={12} tone="faint">Member since</T>
            <T tone="text3">{memberSince(data.createdAt)}</T>
          </Row>
        ) : null}
      </Section>

      <Profile key={`${data.firstName} ${data.lastName}`} first={data.firstName} last={data.lastName} reload={reload} />
      <SignInMethods />

      {data.leagues.length > 0 && <Heading>Linked Leagues</Heading>}
      {data.leagues.map((league) => <LinkedLeague key={league.id} league={league} claim={data.claims[league.id]} reload={reload} />)}
      <Pressable accessibilityRole="button" onPress={() => router.push('/new')} style={({ pressed }) => [s.create, pressed && { borderColor: color.sky }]}>
        <T weight="heading" size={15} tone="muted">Create a league</T>
        <Icon name="plus" size={16} />
      </Pressable>

      <Row style={{ marginTop: 16 }}>
        <Button kind="outline" title="Sign out" style={{ flex: 1 }} onPress={signOut} />
        <Button kind="outline" title="Privacy" style={{ flex: 1 }} onPress={() => Linking.openURL(`${SITE_URL}/privacy`)} />
      </Row>

      <Heading>Danger zone</Heading>
      <DeleteAccount soleAdminLeagues={data.soleAdminLeagues} />
    </Screen>
  )
}

function memberSince(iso: string): string {
  const d = new Date(iso)
  return `${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })} ${d.getFullYear()}`
}

const Heading = ({ children }: { children: string }) => <View style={{ marginTop: 16 }}><H size={20}>{children}</H></View>

function Section({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      {title ? <View style={s.head}><T accessibilityRole="header" weight="headingMedium">{title}</T></View> : null}
      {children}
    </View>
  )
}

function Profile({ first: savedFirst, last: savedLast, reload }: { first: string; last: string; reload: () => Promise<void> }) {
  const [first, setFirst] = useState(savedFirst)
  const [last, setLast] = useState(savedLast)
  const { busy, error, write } = useWrite(reload)
  const unchanged = first.trim() === savedFirst && last.trim() === savedLast

  return (
    <Section title="Profile">
      <View style={{ padding: 16, gap: 16 }}>
        <Row gap={12}>
          <View style={{ flex: 1 }}><Field label="First name" value={first} onChangeText={setFirst} placeholder="Alex" /></View>
          <View style={{ flex: 1 }}><Field label="Last name" value={last} onChangeText={setLast} placeholder="Smith" /></View>
        </Row>
        {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
        <Button title="Save changes" busy={!!busy} disabled={unchanged || !first.trim() || !last.trim()} style={{ alignSelf: 'flex-end' }}
          onPress={() => write('profile', '/api/auth/profile', 'PATCH', { first_name: first.trim(), last_name: last.trim() })} />
      </View>
    </Section>
  )
}

/** Connecting Apple or Google. Hidden when this phone offers neither. */
function SignInMethods() {
  const { user } = useAuth()
  const [error, setError] = useState<string | null>(null)
  const linked = user?.identities?.map((i) => i.provider) ?? []
  const methods = [
    { id: 'apple', name: 'Apple', available: Platform.OS === 'ios', signIn: signInWithApple },
    { id: 'google', name: 'Google', available: !!GOOGLE_WEB_CLIENT_ID, signIn: signInWithGoogle },
  ].filter((m) => m.available || linked.includes(m.id))
  if (methods.length === 0) return null

  async function connect(signIn: (link: boolean) => Promise<string | null>) {
    setError(null)
    const failed = await signIn(true)
    if (failed) setError(failed)
    else await supabase.auth.refreshSession()
  }

  return (
    <Section title="Sign-in methods">
      <T size={12} tone="faint" style={s.line}>An emailed code always works. Connect another way in below.</T>
      {methods.map((m) => (
        <Row key={m.id} style={[s.line, s.rule, { justifyContent: 'space-between' }]}>
          <T tone="text3">{m.name}</T>
          {linked.includes(m.id) ? <T size={12} tone="lime">Connected</T>
            : <Button small kind="outline" title="Connect" label={`Connect ${m.name}`} onPress={() => connect(m.signIn)} />}
        </Row>
      ))}
      {error ? <T accessibilityLiveRegion="polite" size={13} tone="red" style={{ paddingHorizontal: 16, paddingBottom: 12 }}>{error}</T> : null}
    </Section>
  )
}

function LinkedLeague({ league, claim, reload }: { league: League; claim: Claim | undefined; reload: () => Promise<void> }) {
  const { busy, error, write } = useWrite(reload)
  const status = claim?.status ?? null
  const free = status === null || status === 'rejected'
  // A turned-down claim asks again at once, until it is dismissed.
  const [picking, setPicking] = useState(status === 'rejected')
  const url = `/api/league/${league.id}/player-claims`
  const state = !claim ? { tint: color.borderActive, text: 'No player profile linked', name: null }
    : claim.status === 'pending' ? { tint: color.amber, text: 'Pending, claimed as ', name: claim.player_name }
    : claim.status === 'approved' ? { tint: color.lime, text: 'Linked as ', name: claim.admin_override_name ?? claim.player_name }
    : { tint: color.red, text: 'Claim not approved', name: null }

  return (
    <Section>
      <Row gap={12} style={s.line}>
        <View style={{ flex: 1, gap: 4 }}>
          <T weight="headingMedium" tone="text">{league.name}</T>
          <Row gap={6}>
            <View style={[s.dot, { backgroundColor: state.tint }]} />
            <T size={12} tone="muted" style={{ flexShrink: 1 }}>{state.text}{state.name ? <T size={12} tone="text3">{state.name}</T> : null}</T>
          </Row>
        </View>
        {free && !picking && <Button small title="Claim profile" label={`Claim profile in ${league.name}`} onPress={() => setPicking(true)} />}
        {claim?.status === 'pending' && <Button small kind="danger" title="Cancel claim" busy={busy === 'cancel'} onPress={() => write('cancel', `${url}/${claim.id}`, 'DELETE')} />}
      </Row>
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red" style={{ paddingHorizontal: 16, paddingBottom: 8 }}>{error}</T> : null}
      {free && picking && (
        <PlayerClaimPicker leagueId={league.id} busy={busy === 'claim'} onCancel={() => setPicking(false)}
          onClaim={async (name) => { if (await write('claim', url, 'POST', { player_name: name })) setPicking(false) }} />
      )}
    </Section>
  )
}

function DeleteAccount({ soleAdminLeagues }: { soleAdminLeagues: string[] }) {
  const { user } = useAuth()
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function remove() {
    setBusy(true)
    setError(null)
    try {
      let body: { appleAuthorizationCode: string } | undefined
      if (Platform.OS === 'ios' && user?.identities?.some((i) => i.provider === 'apple')) {
        const code = await appleAuthorizationCode()
        if (!code) throw new Error('Confirm with Apple to delete this account.')
        body = { appleAuthorizationCode: code }
      }
      await api('/api/auth/account', 'DELETE', body)
      await AsyncStorage.clear()
      await supabase.auth.signOut({ scope: 'local' })
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      setConfirming(false)
    }
  }

  return (
    <Section>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={{ gap: 2 }}>
          <T tone="text3">Delete account</T>
          <T size={12} tone="faint" style={{ lineHeight: 18 }}>Permanently removes your account and all associated data. This cannot be undone.</T>
        </View>
        {soleAdminLeagues.length > 0 && (
          <T size={12} tone="amber" style={{ lineHeight: 18 }}>
            {`You are the only admin of ${soleAdminLeagues.join(', ')}. Make someone else an admin first, or nobody will be able to run it.`}
          </T>
        )}
        {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
        {confirming ? (
          <Row>
            <Button small kind="outline" title="Cancel" disabled={busy} onPress={() => setConfirming(false)} />
            <Button small kind="danger" title="Yes, delete" busy={busy} style={{ backgroundColor: alpha(color.red, 10) }} onPress={remove} />
          </Row>
        ) : <Button small kind="danger" title="Delete account" style={{ alignSelf: 'flex-start' }} onPress={() => setConfirming(true)} />}
      </View>
    </Section>
  )
}

const s = StyleSheet.create({
  section: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  head: { paddingHorizontal: 16, paddingVertical: 12, borderBottomWidth: 1, borderColor: color.border },
  line: { paddingHorizontal: 16, paddingVertical: 12 },
  rule: { borderTopWidth: 1, borderColor: color.border },
  dot: { width: 6, height: 6, borderRadius: 3 },
  create: { minHeight: 52, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 18 },
})
