import { useState } from 'react'
import { useApi } from '~/lib/useApi'
import { Button, Field, Notice, Pending, Sheet } from '~/ui'

/** Choose your name from the league's unclaimed players. Members only. */
export function PlayerPicker({ leagueId, visible, onClose, onPick }:
  { leagueId: string; visible: boolean; onClose: () => void; onPick: (name: string) => void }) {
  const { data, error, reload } = useApi<{ players: string[] }>(visible ? `/api/league/${leagueId}/player-claims` : null)
  const [search, setSearch] = useState('')
  const names = (data?.players ?? []).filter((n) => n.toLowerCase().includes(search.toLowerCase()))

  return (
    <Sheet visible={visible} title="Which player are you?" onClose={onClose}>
      <Field placeholder="Search player names" value={search} onChangeText={setSearch} autoCorrect={false} />
      {!data ? <Pending error={error} onRetry={reload} /> : names.map((n) => <Button key={n} kind="outline" title={n} onPress={() => onPick(n)} />)}
      {data && names.length === 0 && <Notice>{search ? 'No players match that search.' : 'No unclaimed players. Ask your admin to add you first.'}</Notice>}
    </Sheet>
  )
}
