// Champion cards in the results list (components/QuarterCelebration.tsx, YearCelebration.tsx).
import type { AnnualSummary, QuarterSummary } from '@/lib/sidebar-stats'
import { formatChampionRecord } from '@/lib/standings'
import { ScrollView, StyleSheet, View } from 'react-native'
import { alpha, Button, cardShadow, color, H, Icon, Label, radius, Row, ShareButton, T } from '~/ui'
import { Glow } from '~/ui/Glow'

const SHEEN = [
  { tint: color.lime, opacity: 0.14, x: '18%', y: '10%', r: '55%' },
  { tint: color.sky, opacity: 0.14, x: '85%', y: '0%', r: '50%' },
]

function Champion({ label, name, record }: { label: string; name: string; record: string }) {
  return (
    <Row gap={16} style={s.champion}>
      <View style={{ flex: 1, gap: 8 }}>
        <Label tone="lime">{label}</Label>
        <H size={26} style={{ lineHeight: 30 }}>{name}</H>
        {record ? <Label>{record}</Label> : null}
      </View>
      <View style={s.trophy}><Icon name="trophy" size={24} tint={color.lime} stroke={1.8} /></View>
    </Row>
  )
}

export function QuarterCelebration({ quarter, onShare, onOpen }: { quarter: QuarterSummary; onShare: () => void; onOpen: () => void }) {
  const champion = quarter.entries?.[0]
  if (!champion) return null
  const medals = (quarter.awards ?? []).filter((a) => a.key !== 'champion')
  return (
    <View style={s.card}>
      <Glow spots={SHEEN} />
      <Champion label={`Q${quarter.q} ${quarter.year} · ${quarter.seasonName} Champion`} name={champion.name} record={formatChampionRecord(champion)} />
      {medals.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.medals} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}>
          {medals.map((a) => (
            <View key={a.key} style={s.medal}>
              <Label size={10} tone="violetLight">{a.nickname}</Label>
              <H header={false} size={15}>{a.player}</H>
              <T size={13} tone="muted">{a.stat}</T>
            </View>
          ))}
        </ScrollView>
      )}
      <Row style={s.actions}>
        <Button small kind="outline" title="See the table" onPress={onOpen} style={{ flex: 1 }} />
        <ShareButton kind="primary" onPress={onShare} style={{ flex: 1 }} />
      </Row>
    </View>
  )
}

export function YearCelebration({ annual, onOpen }: { annual: AnnualSummary; onOpen: () => void }) {
  const champion = annual.entries[0]
  if (!champion) return null
  return (
    <View style={s.card}>
      <Glow spots={SHEEN} />
      <Champion label={`${annual.year} · Champion of the Year`} name={champion.name} record={formatChampionRecord(champion)} />
      <Row gap={6} style={{ paddingHorizontal: 16, paddingBottom: 16 }}>
        {[1, 2, 3, 4].map((q) => {
          const name = annual.quarterChampions.find((c) => c.q === q)?.name
          return (
            <View key={q} accessible style={s.quarter}>
              <T weight="mono" size={11} tone="muted">{`Q${q}`}</T>
              <T weight="heading" size={13} tone={name ? 'text' : 'faint'} numberOfLines={1}>{name ? name.split(' ')[0] : annual.unfinishedQuarters.includes(q) ? 'None' : '·'}</T>
            </View>
          )
        })}
      </Row>
      <Row style={s.actions}><Button small kind="outline" title="See the full year" onPress={onOpen} style={{ flex: 1 }} /></Row>
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: alpha(color.lime, 40), borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  champion: { paddingHorizontal: 16, paddingVertical: 18 },
  trophy: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  medals: { borderTopWidth: 1, borderColor: color.border },
  medal: { minWidth: 124, gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 12, paddingVertical: 10 },
  quarter: { flex: 1, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 4, paddingVertical: 8 },
  actions: { borderTopWidth: 1, borderColor: color.border, backgroundColor: alpha(color.sky, 6), paddingHorizontal: 16, paddingVertical: 11 },
})
