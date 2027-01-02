import { useApi } from '~/lib/useApi'
import { Pending } from '~/ui'
import { PickSheet } from '~/ui/PickSheet'

/** Choose your name from the league's unclaimed players. Members only. */
export function PlayerPicker({ leagueId, onClose, onPick }: { leagueId: string; onClose: () => void; onPick: (name: string) => void }) {
  const { data, error, reload } = useApi<{ players: string[] }>(`/api/league/${leagueId}/player-claims`)
  return (
    <PickSheet
      title="Find your name"
      people
      items={(data?.players ?? []).map((n) => ({ value: n, label: n }))}
      empty="Every player here has an account. Ask your admin to add you."
      onPick={onPick}
      onClose={onClose}
    >
      {!data && <Pending error={error} onRetry={reload} />}
    </PickSheet>
  )
}
