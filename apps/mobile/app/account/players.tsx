// Which player you are in each league.
import type { AccountData } from '@/lib/appTypes'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import { useSignedInOnly } from '~/lib/session'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Card, H, Notice, Pending, T } from '~/ui'
import { Page } from '~/ui/Page'
import { PlayerPicker } from '~/ui/PlayerPicker'
import { Status } from '~/ui/Status'

export default function LinkedPlayers() {
  const { userId } = useAuth()
  const { data, error: loadError, refresh, refreshing, reload } = useApi<AccountData>(userId ? '/api/app/account' : null)
  const [picking, setPicking] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  useSignedInOnly()

  async function run(leagueId: string, action: () => Promise<unknown>) {
    setBusy(leagueId)
    setError(null)
    try {
      await action()
      await reload()
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(null)
  }

  return (
    <Page title="Linked players" back refreshing={refreshing} onRefresh={refresh}>
      <T size={15} tone="muted" style={{ lineHeight: 22 }}>Linking your account to a player shows you your own stats, form and place.</T>
      <Notice tone="redLight">{error}</Notice>
      {!data ? <Pending error={loadError} onRetry={refresh} /> : data.leagues.length === 0 ? <T tone="muted">You’re not in a league yet.</T> : data.leagues.map((league) => {
        const claim = data.claims[league.id]
        const linked = claim?.status === 'approved'
        const waiting = claim?.status === 'pending'
        return (
          <Card key={league.id} style={{ gap: 8 }}>
            <H size={17}>{league.name}</H>
            <Status tone={linked ? 'lime' : waiting ? 'warning' : 'ghost'}>
              {linked ? `Linked as ${claim.admin_override_name ?? claim.player_name}` : waiting ? `Waiting for an admin to agree you’re ${claim.player_name}`
                : claim ? 'An admin said no to your last request' : 'Not linked to a player'}
            </Status>
            {waiting ? (
              <Button small kind="outline" title="Cancel request" busy={busy === league.id} style={{ marginTop: 6 }}
                onPress={() => run(league.id, () => api(`/api/league/${league.id}/player-claims/${claim.id}`, 'DELETE'))} />
            ) : !linked && <Button small title="Find your name" busy={busy === league.id} style={{ marginTop: 6 }} onPress={() => setPicking(league.id)} />}
          </Card>
        )
      })}
      {picking && (
        <PlayerPicker leagueId={picking} onClose={() => setPicking(null)}
          onPick={(name) => { const id = picking; setPicking(null); run(id, () => api(`/api/league/${id}/player-claims`, 'POST', { player_name: name })) }} />
      )}
    </Page>
  )
}
