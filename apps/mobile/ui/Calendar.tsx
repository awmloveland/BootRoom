// A month of days to pick one from. Games are in the past, so nothing after today can be picked.
import { DAY_SHORT, formatMonthYear, formatWeekDate, leagueNow, parseWeekDate } from '@/lib/dates'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { longDate } from '~/lib/when'
import { color, H, Label, Panel, Row, T } from '~/ui'
import { RoundButton } from '~/ui/Page'

/** `value` and what `onPick` is given are written '04 Jun 2026', as weeks are. */
export function Calendar({ value, disabled, onPick }: { value: string; disabled?: boolean; onPick: (date: string) => void }) {
  const [month, setMonth] = useState(() => { const d = parseWeekDate(value); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const today = leagueNow()
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const blanks = (month.getDay() + 6) % 7
  const turn = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))
  const last = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()
  return (
    <Panel>
      <Row style={s.month}>
        <RoundButton icon="chevron-left" label="Month before" onPress={() => turn(-1)} />
        <H size={18}>{formatMonthYear(formatWeekDate(month))}</H>
        <View style={{ width: 44 }}>{!last && <RoundButton icon="chevron-right" label="Month after" onPress={() => turn(1)} />}</View>
      </Row>
      <View style={s.days}>
        {[...DAY_SHORT.slice(1), DAY_SHORT[0]].map((d) => <View key={d} style={s.day}><Label size={10}>{d}</Label></View>)}
        {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={s.day} />)}
        {Array.from({ length: days }, (_, i) => {
          const day = new Date(month.getFullYear(), month.getMonth(), i + 1)
          const date = formatWeekDate(day)
          const on = date === value
          const future = day > today
          return (
            <Pressable key={date} accessibilityRole="button" accessibilityLabel={longDate(date)} accessibilityState={{ selected: on, disabled: future }} disabled={future || disabled} onPress={() => onPick(date)} style={s.day}>
              <View style={[s.dayDot, on && { backgroundColor: color.sky }]}>
                <T weight={on ? 'bold' : 'medium'} size={16} tone={on ? 'skyInk' : future ? 'ghost' : 'text'} maxFontSizeMultiplier={1.2}>{i + 1}</T>
              </View>
            </Pressable>
          )
        })}
      </View>
    </Panel>
  )
}

const s = StyleSheet.create({
  month: { justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.borderSoft },
  days: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  day: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  dayDot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
})
