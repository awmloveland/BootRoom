import { LEAGUE_DAYS } from '@/lib/leagueDetails'
import { View } from 'react-native'
import { Row } from '~/ui'
import { Group, Select } from '~/ui/controls'

const DAYS = LEAGUE_DAYS.map((d) => ({ value: d, label: d }))
/** Every quarter of an hour, as on the website. */
const TIMES = Array.from({ length: 96 }, (_, i) => {
  const time = `${String(Math.floor(i / 4)).padStart(2, '0')}:${String((i % 4) * 15).padStart(2, '0')}`
  return { value: time, label: time }
})

export function DayTimeFields({ day, onDay, time, onTime }: { day: string; onDay: (d: string) => void; time: string; onTime: (t: string) => void }) {
  // A time saved off the quarter hour still has to show.
  const times = !time || TIMES.some((t) => t.value === time) ? TIMES : [{ value: time, label: time }, ...TIMES]
  return (
    <Row gap={12} style={{ alignItems: 'flex-start' }}>
      <View style={{ flex: 1 }}><Group label="Day"><Select label="Day" value={day} options={DAYS} onChange={onDay} placeholder="Select day" /></Group></View>
      <View style={{ flex: 1 }}><Group label="Kick-off time"><Select label="Kick-off time" value={time} options={times} onChange={onTime} placeholder="Select time" /></Group></View>
    </Row>
  )
}
