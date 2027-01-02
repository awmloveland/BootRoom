// Win % alongside each regular teammate, best first.
import type { TeammateStat } from '@/lib/sidebar-stats'
import { StyleSheet, View } from 'react-native'
import { color, Num, T } from '~/ui'

export function TeammatesChart({ teammates }: { teammates: TeammateStat[] }) {
  return (
    <View>
      {teammates.map((t, i) => (
        <View key={t.name} accessible accessibilityLabel={`${t.name}: ${t.winRate}% win rate from ${t.played} games together`} style={s.row}>
          <T weight={i ? 'bodyMedium' : 'bold'} size={14.5} tone={i ? 'text3' : 'text'} numberOfLines={1} style={{ width: 112 }}>{t.name}</T>
          <View style={s.track}><View style={[s.bar, { width: `${t.winRate}%`, backgroundColor: i ? '#2f527a' : color.sky }]} /></View>
          <Num size={14} tone={i ? 'text' : 'sky'} style={{ width: 42, textAlign: 'right' }}>{`${t.winRate}%`}</Num>
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 38 },
  track: { flex: 1, height: 8, borderRadius: 3, overflow: 'hidden', backgroundColor: color.surface3 },
  bar: { height: 8, borderRadius: 3 },
})
