import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { useApi } from '~/lib/useApi'
import { Button, color, Field, Pending, Row, T } from '~/ui'
import { PickList } from '~/ui/controls'

/**
 * The league's players nobody has claimed (components/PlayerClaimPicker.tsx).
 * With `selectionOnly`, tapping a name picks it at once.
 */
export function PlayerClaimPicker({ leagueId, onClaim, onCancel, busy, selectionOnly, footer }: {
  leagueId: string; onClaim: (name: string) => void; onCancel: () => void; busy?: boolean; selectionOnly?: boolean
  footer?: string
}) {
  const { data, error, reload } = useApi<{ players: string[] }>(`/api/league/${leagueId}/player-claims`)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState('')
  const names = (data?.players ?? []).filter((n) => n.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <View style={s.panel}>
      <Field placeholder="Search player names…" value={search} onChangeText={setSearch} autoCorrect={false} style={{ backgroundColor: color.surface }} />
      {!data ? <Pending error={error} onRetry={reload} />
        : names.length > 0 ? <PickList options={names.map((n) => ({ value: n, label: n }))} value={selected} onPick={selectionOnly ? onClaim : setSelected} disabled={busy} />
        : <T size={13} tone="faint">{search ? 'No players match that search.' : 'No unclaimed players found.'}</T>}
      <Row>
        {!selectionOnly && <Button small title="Submit claim" busy={busy} disabled={!names.includes(selected)} onPress={() => onClaim(selected)} />}
        <Button small kind="outline" title="Cancel" disabled={busy} onPress={onCancel} />
      </Row>
      <T size={12} tone="faint" style={{ lineHeight: 18 }}>
        {footer ?? "Can't find your name? Ask your league admin to add you as a player first, then come back here to link your account."}
      </T>
    </View>
  )
}

const s = StyleSheet.create({
  panel: { gap: 12, borderTopWidth: 1, borderColor: color.border, backgroundColor: color.surface2, padding: 16 },
})
