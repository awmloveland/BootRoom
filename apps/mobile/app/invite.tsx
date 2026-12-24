// An invite link, /invite?token=. Signing in opens over this screen and comes
// back to it, so the invite is not lost.
import { router, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { supabase } from '~/lib/supabase'
import { clearCache } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, H, Pending, Screen, T } from '~/ui'

interface Preview { league_name: string; league_slug: string; target_email: string | null }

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
      if (failed) return setError(/invalid or expired/i.test(failed.message) ? 'This invite has expired.' : 'Could not join. Try again.')
      await clearCache()
      router.replace(`/${found.league_slug}/overview`)
    })
  }, [found?.league_slug, userId, mismatch, attempt])

  if (preview === 'invalid') {
    return (
      <Screen>
        <T center tone="muted">This invite may have expired or been revoked. Ask the league admin for a new link.</T>
        <Button kind="outline" title="Home" onPress={() => router.replace('/')} />
      </Screen>
    )
  }
  if (!found || loading || error) return <Pending error={error} onRetry={() => setAttempt(attempt + 1)} />

  return (
    <Screen>
      <Card>
        <H>{`Join ${found.league_name}`}</H>
        {!userId ? (
          <>
            <T tone="muted">Sign in or create an account to accept your invite.</T>
            <Button title="Continue" onPress={() => router.push('/sign-in')} />
          </>
        ) : mismatch ? (
          <>
            <T tone="muted">{`This invite is for ${found.target_email}. You are signed in as ${user?.email}.`}</T>
            <Button title="Sign out and try again" onPress={async () => { await supabase.auth.signOut(); await clearCache() }} />
          </>
        ) : (
          <T tone="muted">Joining…</T>
        )}
      </Card>
    </Screen>
  )
}
