// Settings → Players: the squad, with each player's strength, mentality and
// member link (components/PlayerRosterPanel.tsx). Changes save as you tap.
import type { Mentality, PlayerAttribute } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { useWrite } from '~/lib/useWrite'
import { alpha, Button, color, Field, Icon, radius, Row, T } from '~/ui'
import { Group, MentalityControl, PlayerPill, StrengthPills } from '~/ui/controls'
import { MemberPicker, PlayerEditor, STRENGTH_GAMES } from '~/ui/PlayerEditor'
import { Badge, Divider } from '~/ui/Widget'

const SHORT: Record<Mentality, string> = { goalkeeper: 'GK', defensive: 'DEF', balanced: 'BAL', attacking: 'ATT' }

export function RosterSettings({ leagueId, roster, reload }: { leagueId: string; roster: PlayerAttribute[]; reload: () => Promise<unknown> }) {
  const [open, setOpen] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  return (
    <View style={{ gap: 6 }}>
      <Row style={{ marginBottom: 8 }}>
        <T weight={roster.length ? 'heading' : 'body'} size={roster.length ? 16 : 14} tone={roster.length ? 'text' : 'muted'} style={{ flex: 1 }}>
          {roster.length === 0 ? 'No players in this league yet.' : `${roster.length} ${roster.length === 1 ? 'Player' : 'Players'}`}
        </T>
        <Button small title="+ Add player" label="Add player" onPress={() => setAdding(true)} />
      </Row>

      {roster.length > 0 && (
        <View style={s.tip}>
          <T size={12} weight="medium" tone="sky">Strength & mentality influence Auto-Pick</T>
          <T size={12} tone="muted" style={{ lineHeight: 18 }}>
            <Em>Strength</Em> is your private read on each player. Only admins ever see it. Set <Em>Below / Average / Above</Em> for players new to the league; it stops contributing after their first {STRENGTH_GAMES} games. <Em>Mentality</Em> (GK · DEF · BAL · ATT) tells Auto-Pick where they're best deployed. Changes save as you tap.
          </T>
        </View>
      )}

      {roster.map((p) => (
        <PlayerRow key={p.name} leagueId={leagueId} player={p} open={open === p.name} onToggle={() => setOpen(open === p.name ? null : p.name)} reload={reload} />
      ))}

      {adding && <PlayerEditor leagueId={leagueId} name={null} existing={roster.map((p) => p.name)} onClose={() => { setAdding(false); reload() }} />}
    </View>
  )
}

const Em = ({ children }: { children: React.ReactNode }) => <T size={12} tone="text3">{children}</T>

function PlayerRow({ leagueId, player, open, onToggle, reload }:
  { leagueId: string; player: PlayerAttribute; open: boolean; onToggle: () => void; reload: () => Promise<unknown> }) {
  const { busy, error, setError, write } = useWrite(reload)
  // The tapped choice, shown while it saves.
  const [pending, setPending] = useState<Partial<Pick<PlayerAttribute, 'strength' | 'mentality'>>>({})
  const [panel, setPanel] = useState<'rename' | 'delete' | 'link' | null>(null)
  const [name, setName] = useState(player.name)
  const url = `/api/league/${leagueId}/players/${encodeURIComponent(player.name)}`
  const { strength, mentality } = { ...player, ...pending }
  const gamesLeft = STRENGTH_GAMES - (player.played ?? 0)

  async function save(update: typeof pending) {
    setPending(update)
    await write('save', url, 'PATCH', update)
    setPending({})
  }
  const show = (next: typeof panel) => { setPanel(next); setName(player.name); setError(null) }
  async function rename() {
    const next = name.trim()
    if (next && next !== player.name && await write('rename', `${url}/rename`, 'PATCH', { new_name: next })) show(null)
  }

  return (
    <View style={[s.row, (open || panel === 'rename') && { borderColor: color.borderStrong }, (panel === 'delete' || !!error) && { borderColor: alpha(color.red, 40) }]}>
      <Row gap={4} style={s.head}>
        <Pressable accessibilityRole="button" accessibilityLabel={`Rename ${player.name}`} hitSlop={{ top: 8, bottom: 8, left: 8, right: 4 }} onPress={() => show(panel === 'rename' ? null : 'rename')} style={s.name}>
          <T weight="medium" tone="text" numberOfLines={1} style={{ flexShrink: 1 }}>{player.name}</T>
          <Icon name="pencil" size={12} tint={color.ghost} />
        </Pressable>
        <Pressable accessibilityRole="button" accessibilityLabel={`${open ? 'Collapse' : 'Expand'} ${player.name}`} accessibilityState={{ expanded: open }} onPress={onToggle} style={s.toggle}>
          {player.linked_display_name ? <View style={{ flexShrink: 1 }}><Badge kind="lime" dot size={8}>{player.linked_display_name}</Badge></View> : null}
          <Badge kind="sky" size={8}>{SHORT[mentality]}</Badge>
          <View style={open && { transform: [{ rotate: '180deg' }] }}><Icon name="chevron-down" size={14} tint={color.faint} /></View>
        </Pressable>
      </Row>

      {panel === 'rename' && (
        <View style={[s.section, { borderColor: alpha(color.sky, 35), backgroundColor: alpha(color.sky, 8) }]}>
          <Field label="Rename player" value={name} onChangeText={setName} maxLength={50} autoCorrect={false} autoFocus returnKeyType="done" onSubmitEditing={rename} />
          <Row>
            <Button small title="Save" busy={busy === 'rename'} disabled={!name.trim() || name.trim() === player.name} onPress={rename} />
            <Button small kind="outline" title="Cancel" onPress={() => show(null)} />
          </Row>
        </View>
      )}

      {open && (
        <View style={s.section}>
          {gamesLeft > 0 && (
            <Group label="Strength" aside={`no longer used after ${gamesLeft} more ${gamesLeft === 1 ? 'game' : 'games'}`}>
              <StrengthPills value={strength} onChange={(v) => save({ strength: v })} disabled={!!busy} />
            </Group>
          )}
          <Group label="Mentality"><MentalityControl value={mentality} onChange={(v) => save({ mentality: v })} disabled={!!busy} /></Group>
          <Group label="Member link">
            {player.linked_display_name ? <Badge kind="lime" dot style={{ alignSelf: 'flex-start' }}>{player.linked_display_name}</Badge>
              : panel === 'link' ? (
                <MemberPicker leagueId={leagueId} onCancel={() => show(null)} onPick={async (userId) => {
                  if (await write('link', `/api/league/${leagueId}/player-claims/assign`, 'POST', { user_id: userId, player_name: player.name })) show(null)
                }} />
              ) : <View style={{ flexDirection: 'row' }}><PlayerPill dashed name="+ Link member" onPress={() => show('link')} /></View>}
          </Group>
          {panel !== 'delete' && (
            <>
              <Divider />
              <Pressable accessibilityRole="button" hitSlop={12} onPress={() => show('delete')} style={{ flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start' }}>
                <Icon name="trash-2" size={12} tint={color.faint} />
                <T size={12} tone="faint">Delete player</T>
              </Pressable>
            </>
          )}
        </View>
      )}

      {open && panel === 'delete' && (
        <View style={[s.section, { borderColor: alpha(color.red, 35), backgroundColor: alpha(color.red, 8) }]}>
          <T weight="medium" tone="text">{`Delete ${player.name}?`}</T>
          <T size={12} tone="muted" style={{ lineHeight: 18 }}>
            {`They'll be removed from the roster, the Players tab and the team builder. Past match lineups keep their name.${player.linked_display_name ? ` ${player.linked_display_name} will be unlinked.` : ''} This can't be undone.`}
          </T>
          <Row>
            <Button small kind="danger" title="Delete" label={`Delete ${player.name}`} busy={busy === 'delete'} onPress={() => write('delete', url, 'DELETE')} />
            <Button small kind="outline" title="Cancel" onPress={() => show(null)} />
          </Row>
        </View>
      )}
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red" style={{ paddingHorizontal: 12, paddingBottom: 10 }}>{error}</T> : null}
    </View>
  )
}

const s = StyleSheet.create({
  tip: { gap: 2, marginBottom: 8, borderWidth: 1, borderColor: alpha(color.sky, 35), borderRadius: 8, backgroundColor: alpha(color.sky, 8), paddingHorizontal: 14, paddingVertical: 10 },
  row: { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, overflow: 'hidden' },
  head: { minHeight: 44, paddingHorizontal: 12 },
  name: { flexShrink: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  toggle: { flexGrow: 1, flexShrink: 1, minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingLeft: 8 },
  section: { gap: 12, borderTopWidth: 1, borderColor: color.border, borderRadius: radius.control, padding: 12 },
})
