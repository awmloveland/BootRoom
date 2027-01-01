// Win % alongside each regular teammate, best first.
import type { TeammateStat } from '@/lib/sidebar-stats'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, color, Num, Row, T } from '~/ui'

const LIMIT = 8

export function TeammatesChart({ teammates }: { teammates: TeammateStat[] }) {
  const [all, setAll] = useState(false)
  return (
    <View>
      {(all ? teammates : teammates.slice(0, LIMIT)).map((t, i) => (
        <Row key={t.name} gap={14} style={{ minHeight: 33 }}>
          <View accessible accessibilityLabel={`${t.name}: ${t.winRate}% win rate from ${t.played} games together`} style={s.row}>
            <T size={15} tone="text3" numberOfLines={1} style={{ width: 112 }}>{t.name}</T>
            <View style={s.track}><View style={[s.bar, { width: `${t.winRate}%`, backgroundColor: i === 0 ? color.sky : '#5c86b8' }]} /></View>
            <Num size={15} style={{ width: 44, textAlign: 'right' }}>{`${t.winRate}%`}</Num>
          </View>
        </Row>
      ))}
      {teammates.length > LIMIT && <Button small kind="link" title={all ? 'Show fewer' : `Show all ${teammates.length}`} onPress={() => setAll(!all)} />}
    </View>
  )
}

const s = StyleSheet.create({
  row: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 10 },
  track: { flex: 1, height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(120,120,128,.28)' },
  bar: { height: 8, borderRadius: 4 },
})
