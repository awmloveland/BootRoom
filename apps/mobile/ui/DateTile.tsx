import { DAY_SHORT, parseWeekDate } from '@/lib/dates'
import { StyleSheet, View } from 'react-native'
import { color, H, Label } from '~/ui'

/** A game's day as a page from a calendar. */
export function DateTile({ date, on }: { date: string | null; on: boolean }) {
  if (!date) return <View style={[s.tile, s.empty]}><Label tone="ghost">TBC</Label></View>
  const [day, month] = date.split(' ')
  return (
    <View style={[s.tile, { borderColor: on ? color.borderActive : color.border }]}>
      <Label tone={on ? 'sky' : 'muted'} maxFontSizeMultiplier={1.1}>{DAY_SHORT[parseWeekDate(date).getDay()]}</Label>
      <H header={false} size={23} maxFontSizeMultiplier={1.1}>{parseInt(day, 10)}</H>
      <Label maxFontSizeMultiplier={1.1}>{month}</Label>
    </View>
  )
}

const s = StyleSheet.create({
  tile: { width: 56, minHeight: 54, gap: 3, alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderWidth: 1, borderRadius: 8, backgroundColor: color.surface2 },
  empty: { borderStyle: 'dashed', borderColor: color.borderStrong, backgroundColor: undefined },
})
