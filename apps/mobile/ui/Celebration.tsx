// Champion cards in the results list (components/QuarterCelebration.tsx, YearCelebration.tsx).
import { buildResultHeadline, type FinalGameShare } from '@/lib/shareText'
import type { AnnualSummary, QuarterSummary } from '@/lib/sidebar-stats'
import { formatChampionRecord } from '@/lib/standings'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { alpha, Button, cardShadow, color, Icon, Label, radius, Row, T } from '~/ui'
import { Glow } from '~/ui/Glow'

const SHEEN = [
  { tint: color.lime, opacity: 0.14, x: '18%', y: '10%', r: '55%' },
  { tint: color.sky, opacity: 0.14, x: '85%', y: '0%', r: '50%' },
]

function Champion({ label, name, record }: { label: string; name: string; record: string }) {
  return (
    <Row gap={16} style={s.champion}>
      <View style={{ flex: 1, gap: 8 }}>
        <Label tone="lime" track={0.2}>{label}</Label>
        <T weight="heading" size={26} tone="text" style={{ letterSpacing: -0.78, lineHeight: 28 }}>{name}</T>
        {record ? <Label weight="monoRegular" size={10} track={0.14} tone="muted">{record}</Label> : null}
      </View>
      <View style={s.trophy}><Icon name="trophy" size={24} tint={color.lime} stroke={1.8} /></View>
    </Row>
  )
}

function SeeMore({ title, onPress }: { title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={10} onPress={onPress}>
      <Label size={9.5} track={0.14} tone="muted" style={{ textAlign: 'center' }}>{title}</Label>
    </Pressable>
  )
}

/** The game that settled the quarter, above its champion. */
function FinalGame({ game }: { game: FinalGameShare }) {
  const winners = game.result === 'teamA' ? game.teamA : game.result === 'teamB' ? game.teamB : null
  return (
    <View style={{ borderBottomWidth: 1, borderColor: color.border, paddingHorizontal: 22, paddingVertical: 16 }}>
      <Label size={8.5} track={0.16}>Final game</Label>
      <T weight="heading" size={15} tone="text" style={{ marginTop: 6, letterSpacing: -0.3 }}>
        {game.result === 'dnf' ? buildResultHeadline(null, 0, true) : buildResultHeadline(game.result, game.goalDifference, false)}
      </T>
      {winners && <T size={12} tone={game.result === 'teamA' ? 'skyLight' : 'violetLight'} style={{ marginTop: 4, lineHeight: 19 }}>{winners.join(', ')}</T>}
      {game.highlights.length > 0 && (
        <View style={{ marginTop: 10, gap: 4 }}>{game.highlights.map((line) => <T key={line} size={12} tone="text3">{line}</T>)}</View>
      )}
    </View>
  )
}

/** In the results list, or with `finalGame` inside the dialog that recorded it. */
export function QuarterCelebration({ quarter, finalGame, onShare, onOpen }:
  { quarter: QuarterSummary; finalGame?: FinalGameShare; onShare: () => void; onOpen?: () => void }) {
  const champion = quarter.entries?.[0]
  if (!champion) return null
  const medals = (quarter.awards ?? []).filter((a) => a.key !== 'champion')
  return (
    <View style={finalGame ? { overflow: 'hidden' } : s.card}>
      <Glow spots={SHEEN} />
      {finalGame && <FinalGame game={finalGame} />}
      <Champion label={`Q${quarter.q} ${quarter.year} · ${quarter.seasonName} Champion`} name={champion.name} record={formatChampionRecord(champion)} />
      {medals.length > 0 && (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.medals} contentContainerStyle={{ gap: 8, paddingHorizontal: 14, paddingVertical: 12 }}>
          {medals.map((a) => (
            <View key={a.key} style={s.medal}>
              <Label size={8.5} track={0.16} tone="violet">{a.nickname}</Label>
              <T weight="bold" size={12} tone="text">{a.player}</T>
              <Label weight="monoRegular" track={0.08}>{a.stat}</Label>
            </View>
          ))}
        </ScrollView>
      )}
      <View style={s.actions}>
        <Button title="Share the glory" onPress={onShare} />
        {onOpen && <SeeMore title="See full standings →" onPress={onOpen} />}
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
      <Champion label={`${annual.year} · Champion of the Year`} name={champion.name} record={formatChampionRecord(champion)} />
      <Row gap={6} style={{ paddingHorizontal: 14, paddingBottom: 14 }}>
        {[1, 2, 3, 4].map((q) => {
          const name = annual.quarterChampions.find((c) => c.q === q)?.name
          return (
            <View key={q} accessible style={s.quarter}>
              <T weight="mono" size={10} tone="muted">{`Q${q}`}</T>
              <T weight="heading" size={13} tone={name ? 'text' : 'faint'} numberOfLines={1}>{name ? name.split(' ')[0] : annual.unfinishedQuarters.includes(q) ? 'DNF' : 'N/A'}</T>
            </View>
          )
        })}
      </Row>
      <View style={s.actions}><SeeMore title="See the full year →" onPress={onOpen} /></View>
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', boxShadow: cardShadow },
  champion: { paddingHorizontal: 22, paddingTop: 20, paddingBottom: 18 },
  trophy: { width: 52, height: 52, borderRadius: 26, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  medals: { borderTopWidth: 1, borderColor: color.border },
  medal: { minWidth: 124, gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 12, paddingVertical: 10 },
  quarter: { flex: 1, alignItems: 'center', gap: 4, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, paddingHorizontal: 4, paddingVertical: 8 },
  actions: { gap: 12, borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 16, paddingVertical: 14 },
})
