// One past game, added during league setup (components/new-league/ImportGameModal.tsx).
import { shiftWeeks } from '@/components/new-league/confidence'
import { DAY_LONG, parseWeekDate } from '@/lib/dates'
import type { Winner } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Button, color, Icon, Label, radius, T } from '~/ui'
import { Group, OutcomePicker, PlayerPill, Stepper } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'
import { PlayerEditor } from '~/ui/PlayerEditor'
import { LineupEditor } from '~/ui/WeekEditor'

/** `date` is 'DD MMM YYYY' and identifies the game: no two can share one. */
export interface DraftGame { date: string; teamA: string[]; teamB: string[]; winner: Winner; goalDifference: number }

export function ImportGame({ leagueId, title, draft, editing, roster, latestMatchDay, takenDates, onRosterChange, onSave, onDelete, onClose }: {
  leagueId: string; title: string; draft: DraftGame; editing: boolean; roster: string[]
  /** The newest date a past game can have. */
  latestMatchDay: string
  takenDates: string[]
  onRosterChange: () => void; onSave: (game: DraftGame) => void; onDelete: () => void; onClose: () => void
}) {
  const [date, setDate] = useState(draft.date)
  const [teamA, setTeamA] = useState(draft.teamA)
  const [teamB, setTeamB] = useState(draft.teamB)
  const [winner, setWinner] = useState(draft.winner)
  const [margin, setMargin] = useState(Math.max(1, draft.goalDifference))
  const [adding, setAdding] = useState(false)

  const blocker = teamA.length === 0 || teamB.length === 0 ? 'Pick both teams to save'
    : !winner ? 'Pick a result to save'
    : takenDates.includes(date) ? 'You already have a game on that date' : null

  const week = (by: number, name: 'chevron-left' | 'chevron-right', label: string, off = false) => (
    <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityState={{ disabled: off }} disabled={off} onPress={() => setDate(shiftWeeks(date, by))} style={[s.arrow, off && { opacity: 0.3 }]}>
      <Icon name={name} size={16} />
    </Pressable>
  )

  return (
    <Dialog title={title} onClose={onClose} footer={
      <>
        {editing && <Button kind="danger" title="Delete game" style={{ flex: 1 }} onPress={onDelete} />}
        <Button kind="accent" title={blocker ?? (editing ? 'Save changes' : 'Save game')} disabled={!!blocker} style={{ flex: 1 }}
          onPress={() => onSave({ date, teamA, teamB, winner, goalDifference: winner === 'draw' ? 0 : margin })} />
      </>
    }>
      <Group label="Date">
        <View style={s.date}>
          {week(-1, 'chevron-left', 'A week earlier')}
          <View style={{ flex: 1, alignItems: 'center' }}>
            <T weight="mono" size={13} tone="text">{`${parseInt(date, 10)} ${date.slice(3)}`}</T>
            <Label weight="monoRegular" size={8.5} track={0.14} tone="ghost">{DAY_LONG[parseWeekDate(date).getDay()]}</Label>
          </View>
          {week(1, 'chevron-right', 'A week later', parseWeekDate(date) >= parseWeekDate(latestMatchDay))}
        </View>
      </Group>
      <Group label="Lineups">
        <LineupEditor teamA={teamA} teamB={teamB} names={roster} onTeamA={setTeamA} onTeamB={setTeamB} />
        <View style={{ flexDirection: 'row' }}><PlayerPill dashed name="+ Add player" onPress={() => setAdding(true)} /></View>
      </Group>
      <Group label="Result"><OutcomePicker value={winner} onChange={(w) => { if (w !== 'dnf') setWinner(w) }} /></Group>
      {winner && winner !== 'draw' ? (
        <Group label="Margin of victory">
          <View style={{ flexDirection: 'row' }}><Stepper label="margin" value={margin} onChange={setMargin} /></View>
        </Group>
      ) : null}
      {adding && <PlayerEditor leagueId={leagueId} name={null} existing={roster} onClose={() => { setAdding(false); onRosterChange() }} />}
    </Dialog>
  )
}

const s = StyleSheet.create({
  date: { minHeight: 44, flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.bg },
  arrow: { width: 44, alignItems: 'center', justifyContent: 'center' },
})
