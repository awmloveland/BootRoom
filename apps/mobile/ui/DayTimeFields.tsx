import { LEAGUE_DAYS } from '@/lib/leagueDetails'
import { Chips, Field, Label } from '~/ui'

export function DayTimeFields({ day, onDay, time, onTime }: { day: string; onDay: (d: string) => void; time: string; onTime: (t: string) => void }) {
  return (
    <>
      <Label>Match day</Label>
      <Chips options={LEAGUE_DAYS.map((d) => ({ value: d, label: d.slice(0, 3) }))} value={day} onChange={onDay} />
      <Field label="Kick-off (24 hour, e.g. 18:30)" value={time} onChangeText={onTime} keyboardType="numbers-and-punctuation" maxLength={5} />
    </>
  )
}
