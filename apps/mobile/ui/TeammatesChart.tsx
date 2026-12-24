// Win % alongside each regular teammate (components/TeammatesChart.tsx).
import type { TeammateStat } from '@/lib/sidebar-stats'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { Button, color, Label, radius, Row, Sheet, T, type Tone } from '~/ui'

const CHART_LIMIT = 8
const PLOT = 110
const SCALE = 0.86

type Rank = 'best' | 'worst' | 'mid'
const TONES: Record<Rank, { bar: string; text: Tone }> = {
  best: { bar: color.sky, text: 'skyLight' },
  worst: { bar: color.red, text: 'red' },
  mid: { bar: '#22405f', text: 'muted' },
}

/** The strongest and weakest of two or more stand out. */
const rankAt = (i: number, n: number): Rank => (n > 1 && i === 0 ? 'best' : n > 1 && i === n - 1 ? 'worst' : 'mid')
const record = (t: TeammateStat) => `${t.won}W · ${t.drew}D · ${t.played - t.won - t.drew}L · ${t.played} together`

export function TeammatesChart({ playerName, teammates }: { playerName: string; teammates: TeammateStat[] }) {
  const [picked, setPicked] = useState<string | null>(null)
  const [showAll, setShowAll] = useState(false)
  const n = teammates.length
  const columns = teammates.slice(0, CHART_LIMIT)
  const chosen = columns.find((t) => t.name === picked)

  return (
    <View>
      <Row gap={8} style={{ alignItems: 'flex-start' }}>
        <View style={{ width: 22, height: PLOT }}>
          {[100, 50, 0].map((v) => (
            <T key={v} weight="monoRegular" size={8.5} tone="ghost" maxFontSizeMultiplier={1.1} style={[s.tick, { bottom: v * SCALE - 6 }]}>{v}</T>
          ))}
        </View>
        <View style={{ flex: 1 }}>
          <View style={s.plot}>
            {[50, 100].map((v) => <View key={v} style={[s.guide, { bottom: v * SCALE }]} />)}
            {columns.map((t, i) => {
              const tone = TONES[rankAt(i, n)]
              return (
                <Pressable
                  key={t.name}
                  accessibilityRole="button"
                  accessibilityState={{ selected: picked === t.name }}
                  accessibilityLabel={`${t.name}: ${t.winRate}% win rate, ${record(t)}`}
                  onPress={() => setPicked(picked === t.name ? null : t.name)}
                  style={[s.column, chosen && chosen !== t && { opacity: 0.4 }]}
                >
                  <T weight="mono" size={9} tone={tone.text} maxFontSizeMultiplier={1.1}>{t.winRate}</T>
                  <View style={[s.bar, { height: Math.max(2, Math.round(t.winRate * SCALE)), backgroundColor: tone.bar }]} />
                </Pressable>
              )
            })}
          </View>
          <Row gap={6} style={{ height: 38, alignItems: 'flex-start' }}>
            {columns.map((t, i) => (
              <View key={t.name} style={{ flex: 1 }}>
                <T weight="monoRegular" size={8.5} tone={TONES[rankAt(i, n)].text} numberOfLines={1} maxFontSizeMultiplier={1.1} style={s.name}>{t.name.split(' ')[0]}</T>
              </View>
            ))}
          </Row>
        </View>
      </Row>

      {chosen && (
        <View style={s.detail}>
          <T weight="bold" size={12} tone="text">{chosen.name}</T>
          <Label weight="monoRegular" size={8.5} track={0.1} tone="muted">{`${chosen.winRate}% win rate · ${record(chosen)}`}</Label>
        </View>
      )}
      {n > columns.length && <Button small kind="outline" title={`See all (${n})`} style={{ marginTop: 12 }} onPress={() => setShowAll(true)} />}

      <Sheet visible={showAll} title="Win % with teammates" meta={`${playerName} · ${n} teammates · Min 5 together`} onClose={() => setShowAll(false)}>
        <View>
          {teammates.map((t, i) => {
            const tone = TONES[rankAt(i, n)]
            return (
              <Row key={t.name} gap={12} style={[s.listRow, i === n - 1 && { borderBottomWidth: 0 }]}>
                <T weight="monoRegular" size={10} tone="ghost" style={{ width: 20, textAlign: 'right' }}>{i + 1}</T>
                <View style={{ flex: 1, gap: 2 }}>
                  <T weight="medium" size={13} tone="text" numberOfLines={1}>{t.name}</T>
                  <Label weight="monoRegular" size={8.5} track={0.1}>{record(t)}</Label>
                </View>
                <View style={s.track}><View style={{ height: 6, borderRadius: 3, width: `${t.winRate}%`, backgroundColor: tone.bar }} /></View>
                <T weight="mono" tone={tone.text} style={{ width: 44, textAlign: 'right' }}>{`${t.winRate}%`}</T>
              </Row>
            )
          })}
        </View>
      </Sheet>
    </View>
  )
}

const s = StyleSheet.create({
  tick: { position: 'absolute', right: 0 },
  plot: { height: PLOT, flexDirection: 'row', alignItems: 'flex-end', gap: 6, borderBottomWidth: 1, borderColor: color.borderStrong },
  guide: { position: 'absolute', left: 0, right: 0, borderTopWidth: 1, borderStyle: 'dashed', borderColor: color.borderSoft },
  column: { flex: 1, height: PLOT, alignItems: 'center', justifyContent: 'flex-end', gap: 3 },
  bar: { width: '100%', maxWidth: 28, borderTopLeftRadius: 2, borderTopRightRadius: 2 },
  name: { position: 'absolute', top: 5, right: '50%', width: 60, textAlign: 'right', transformOrigin: 'top right', transform: [{ rotate: '-45deg' }] },
  detail: { gap: 4, marginTop: 8, padding: 10, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2 },
  listRow: { paddingVertical: 10, borderBottomWidth: 1, borderColor: color.borderSoft },
  track: { width: 64, height: 6, borderRadius: 3, backgroundColor: color.bg, overflow: 'hidden' },
})
