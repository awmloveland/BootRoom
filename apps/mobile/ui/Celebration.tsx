// Champion cards in the results list, as on the website (components/QuarterCelebration.tsx, YearCelebration.tsx).
import type { AnnualSummary, QuarterAward, QuarterSummary } from '@/lib/sidebar-stats'
import { formatChampionRecord } from '@/lib/standings'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { alpha, Button, cardShadow, color, H, Icon, Label, radius, Row, T } from '~/ui'
import { Glow } from '~/ui/Glow'

const SHEEN = [
  { tint: color.lime, opacity: 0.14, x: '18%', y: '10%', r: '50%' },
  { tint: color.sky, opacity: 0.14, x: '85%', y: '0%', r: '45%' },
]

function Champion({ label, name, record }: { label: string; name: string; record: string }) {
  return (
    <Row gap={16} style={s.champion}>
      <View style={{ flex: 1, gap: 6 }}>
        <Label size={10} tone="lime">{label}</Label>
        <H size={27} style={{ lineHeight: 31 }}>{name}</H>
        {record ? <Label>{record}</Label> : null}
      </View>
      <View style={s.trophy}><Icon name="trophy" size={24} tint={color.lime} stroke={1.8} /></View>
    </Row>
  )
}

/** Everyone who won something in a quarter besides the title, in a row that scrolls. */
export function Medals({ awards, raised }: { awards: QuarterAward[] | undefined; raised?: boolean }) {
  const medals = (awards ?? []).filter((a) => a.key !== 'champion')
  if (medals.length === 0) return null
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16, paddingVertical: 12 }}>
      {medals.map((a) => (
        <View key={a.key} accessible style={[s.medal, raised && { backgroundColor: color.surface2 }]}>
          <Label size={9.5} tone="violet">{a.nickname}</Label>
          <T weight="bold" size={14} tone="text">{a.player}</T>
          <Label size={9.5} track={0.06} tone="faint">{a.stat}</Label>
        </View>
      ))}
    </ScrollView>
  )
}

function Standings({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => [s.link, pressed && { opacity: 0.6 }]}>
      <Label size={11} track={0.12}>{`${title} →`}</Label>
    </Pressable>
  )
}

export function QuarterCelebration({ quarter, onShare, onOpen }: { quarter: QuarterSummary; onShare: () => void; onOpen: () => void }) {
  const champion = quarter.entries?.[0]
  if (!champion) return null
  return (
    <View style={s.card}>
      <Glow spots={SHEEN} />
      <Champion label={`Q${quarter.q} ${quarter.year} · ${quarter.seasonName} champion`} name={champion.name} record={formatChampionRecord(champion)} />
      <View style={s.section}><Medals awards={quarter.awards} /></View>
      <View style={[s.section, { paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }]}>
        <Button small title="Share the glory" onPress={onShare} />
        <Standings title="See full standings" onPress={onOpen} />
      </View>
    </View>
  )
}

export function YearCelebration({ annual, onOpen }: { annual: AnnualSummary; onOpen: () => void }) {
  const champion = annual.entries[0]
  if (!champion) return null
  return (
    <View style={s.card}>
      <Glow spots={SHEEN} />
      <Champion label={`${annual.year} · Champion of the year`} name={champion.name} record={formatChampionRecord(champion)} />
      <Row gap={6} style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
        {[1, 2, 3, 4].map((q) => {
          const name = annual.quarterChampions.find((c) => c.q === q)?.name
          return (
            <View key={q} accessible style={s.quarter}>
              <Label size={10}>{`Q${q}`}</Label>
              <T weight="bold" size={13.5} tone={name ? 'text' : 'faint'} numberOfLines={1}>{name ? name.split(' ')[0] : annual.unfinishedQuarters.includes(q) ? 'None' : '·'}</T>
            </View>
          )
        })}
      </Row>
      <View style={[s.section, { backgroundColor: alpha(color.sky, 4) }]}><Standings title="See the full year" onPress={onOpen} /></View>
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', boxShadow: cardShadow },
  champion: { paddingHorizontal: 20, paddingTop: 20, paddingBottom: 18 },
  trophy: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  section: { borderTopWidth: 1, borderColor: color.border },
  medal: { minWidth: 128, gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 12, paddingVertical: 10 },
  quarter: { flex: 1, alignItems: 'center', gap: 5, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 4, paddingVertical: 10 },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
})
