// An invite link, /invite?token= (components/InviteAccept.tsx). Signing in opens
// over this screen and comes back to it, so the invite is not lost.
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator } from 'react-native'
import { supabase } from '~/lib/supabase'
import { clearCache } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, color, H, Pending, Row, Screen, T } from '~/ui'

interface Preview { league_name: string; league_slug: string; role: string; target_email: string | null }

export default function Invite() {
  const { token = '' } = useLocalSearchParams<{ token?: string }>()
  const { user, userId, loading } = useAuth()
  const [preview, setPreview] = useState<Preview | 'invalid' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (!token) return setPreview('invalid')
    setError(null)
    supabase.rpc('preview_invite', { invite_token: token }).then(({ data, error: failed }) => {
      if (failed) return setError('Could not open the invite. Check your connection.')
      setPreview((Array.isArray(data) && (data[0] as Preview)) || 'invalid')
    })
  }, [token, attempt])

  const found = preview && preview !== 'invalid' ? preview : null
  const mismatch = !!found?.target_email && !!user?.email && found.target_email.toLowerCase() !== user.email.toLowerCase()

  useEffect(() => {
    if (!found || !userId || mismatch) return
    supabase.rpc('accept_game_invite', { invite_token: token }).then(async ({ error: failed }) => {
      if (failed) return /invalid or expired/i.test(failed.message) ? setPreview('invalid') : setError('Could not join. Try again.')
      await clearCache()
      router.replace(`/${found.league_slug}/overview`)
    })
  }, [found?.league_slug, userId, mismatch, attempt])

  if (preview === 'invalid') {
    return (
      <Shell title="This invite link is no longer valid">
        <T tone="muted" style={{ lineHeight: 21 }}>It may have expired or been revoked. Ask the league admin for a fresh link.</T>
        <Button title="Back to home" onPress={() => router.replace('/')} />
      </Shell>
    )
  }
  if (!found || loading || error) return <Pending error={error} onRetry={() => setAttempt(attempt + 1)} />

  if (!userId) {
    return (
      <Shell title={`You've been invited to join ${found.league_name}`}>
        <T tone="muted" style={{ lineHeight: 21 }}>Sign in or create an account to join as a <T tone="text2">{found.role}</T>.</T>
        <Button title="Create account" onPress={() => router.push({ pathname: '/sign-in', params: { mode: 'signup' } })} />
        <Button kind="outline" title="Sign in" onPress={() => router.push('/sign-in')} />
      </Shell>
    )
  }
  if (mismatch) {
    return (
      <Shell title="This invite is for a different email">
        <T tone="muted" style={{ lineHeight: 21 }}>It was sent to <T tone="text2">{found.target_email}</T> but you're signed in as <T tone="text2">{user?.email}</T>.</T>
        <Button title="Sign out and try again" onPress={async () => { await supabase.auth.signOut(); await clearCache() }} />
      </Shell>
    )
  }
  return (
    <Shell>
      <Row gap={12}>
        <ActivityIndicator color={color.sky} />
        <T tone="muted" style={{ flex: 1 }}>{`Joining ${found.league_name}…`}</T>
      </Row>
    </Shell>
  )
}

function Shell({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <Screen>
      <Card style={{ padding: 24, gap: 16, marginTop: 24 }}>
        {title ? <H size={18}>{title}</H> : null}
        {children}
      </Card>
    </Screen>
  )
}
