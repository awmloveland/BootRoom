// An invite link, /invite?token=. Signing in opens over this screen and comes
// back to it, so the invite is not lost.
import { router, useIsFocused, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { openHome, openNewLeague } from '~/lib/lastLeague'
import { signOut } from '~/lib/session'
import { supabase } from '~/lib/supabase'
import { clearCache } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, H, Pending, T } from '~/ui'
import { Page } from '~/ui/Page'

interface Preview { league_name: string; league_slug: string; target_email: string | null }

export default function Invite() {
  const { token = '' } = useLocalSearchParams<{ token?: string }>()
  const { user, userId, loading } = useAuth()
  const [preview, setPreview] = useState<Preview | 'invalid' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const focused = useIsFocused()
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
    // Waits for the log in page to close, as it may still be asking for a name.
    if (!found || !userId || mismatch || !focused) return
    supabase.rpc('accept_game_invite', { invite_token: token }).then(async ({ error: failed }) => {
      if (failed) return setError(/invalid or expired/i.test(failed.message) ? 'This invite has expired.' : 'Could not join. Try again.')
      await clearCache()
      openNewLeague(found.league_slug)
    })
  }, [found?.league_slug, userId, mismatch, attempt, focused])

  if (preview === 'invalid') {
    return (
      <Page title="Your invite" back>
        <T center tone="muted">This invite has been used or has run out. Ask the league’s admin for a new link.</T>
        <Button kind="outline" title="Home" onPress={() => openHome()} />
      </Page>
    )
  }
  if (!found || loading || error) return <Page title="Your invite" back><Pending error={error} onRetry={() => setAttempt(attempt + 1)} /></Page>

  return (
    <Page title="Your invite" back>
      <Card>
        <H>{`Join ${found.league_name}`}</H>
        {!userId ? (
          <>
            <T tone="muted">Log in or make an account to join.</T>
            <Button small title="Create an account" onPress={() => router.push('/sign-in?new=1')} />
            <Button small kind="outline" title="I already have an account" onPress={() => router.push('/sign-in')} />
          </>
        ) : mismatch ? (
          <>
            <T tone="muted">{`This invite is for ${found.target_email}. You are logged in as ${user?.email}.`}</T>
            <Button small title="Log out and try again" onPress={signOut} />
          </>
        ) : (
          <T tone="muted">Joining…</T>
        )}
      </Card>
    </Page>
  )
}
