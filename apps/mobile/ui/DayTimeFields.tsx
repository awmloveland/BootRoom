import { HH_MM, LEAGUE_DAYS } from '@/lib/leagueDetails'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { color, Field, Icon, Label, Notice, radius, Row, T } from '~/ui'
import { PickSheet } from '~/ui/PickSheet'

export function DayTimeFields({ day, onDay, time, onTime }: { day: string; onDay: (d: string) => void; time: string; onTime: (t: string) => void }) {
  const [picking, setPicking] = useState(false)
  const [left, setLeft] = useState(false)
  return (
    <View style={{ gap: 7 }}>
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 7 }}>
          <Label style={{ marginLeft: 2 }}>Day</Label>
          <Pressable accessibilityRole="button" accessibilityLabel={`Day, ${day || 'not chosen'}`} onPress={() => setPicking(true)} style={s.day}>
            <T size={16} tone={day ? 'text' : 'faint'}>{day || 'Choose'}</T>
            <Icon name="chevron-down" size={18} tint={color.muted} />
          </Pressable>
        </View>
        <View style={{ flex: 1 }}>
          <Field label="Kick-off" placeholder="18:30" value={time} onChangeText={(t) => { setLeft(false); onTime(t) }} onBlur={() => setLeft(true)} keyboardType="numbers-and-punctuation" maxLength={5} />
        </View>
      </Row>
      {left && time !== '' && !HH_MM.test(time) && <Notice tone="warning">Write the time like 18:30.</Notice>}
      {picking && <PickSheet title="Which day?" items={LEAGUE_DAYS.map((d) => ({ value: d, label: d }))} onPick={(d) => { onDay(d); setPicking(false) }} onClose={() => setPicking(false)} />}
    </View>
  )
}

const s = StyleSheet.create({
  day: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 14 },
})
