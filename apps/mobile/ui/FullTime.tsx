// Shown once, straight after a result is saved.
import { getMarginBarWidth } from '@/lib/standings'
import type { Week } from '@/lib/types'
import { StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Button, color, H, Icon, type IconName, Label, Num, Panel, Row, ShareButton, T } from '~/ui'
import { DotField, Glow } from '~/ui/Glow'
import { RoundButton, useHeaderTop } from '~/ui/Page'
import { SplitBar } from '~/ui/Widget'

export interface Fact { icon: IconName; tint: string; title: string; detail: string }

export function FullTime({ week, facts, onShare, onShareChampion, onClose }: {
  week: Week; facts: Fact[]; onShare: () => void
  /** Set when this result finished a quarter. */
  onShareChampion?: () => void; onClose: () => void
}) {
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  const margin = week.goal_difference ?? 0
  const width = getMarginBarWidth(week.winner, margin)
  const headline = week.status === 'dnf' ? 'Didn’t finish' : week.winner === 'draw' ? 'All square' : `${week.winner === 'teamA' ? 'Team A' : 'Team B'} won`
  const decided = week.winner === 'teamA' || week.winner === 'teamB'

  return (
    <View style={s.page}>
      <DotField />
      <Glow spots={[{ tint: decided ? color.lime : color.sky, opacity: 0.1, x: '50%', y: '32%', r: '45%' }]} />
      <View style={{ position: 'absolute', top, left: 16, zIndex: 1 }}><RoundButton icon="x" label="Close" onPress={onClose} /></View>
      <View accessible accessibilityLiveRegion="polite" style={s.middle}>
        <Label size={13} track={0.14}>{`Full time · Week ${week.week}`}</Label>
        {decided && <Num size={124} tone="lime" maxFontSizeMultiplier={1} style={{ lineHeight: 140, letterSpacing: -11 }}>{`+${margin}`}</Num>}
        <H size={decided ? 28 : 40} tone={week.winner === 'teamA' ? 'skyLight' : week.winner === 'teamB' ? 'violetLight' : 'text'}>{headline}</H>
        {week.winner && <View style={{ width: 240, marginTop: 14 }}><SplitBar height={12} gap={2} parts={[{ value: width, tint: color.sky }, { value: 100 - width, tint: color.violet }]} /></View>}
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 12) + 4, gap: 14 }}>
        {facts.length > 0 && (
          <Panel>
            {facts.map((f, i) => (
              <Row key={f.title} gap={12} style={[s.fact, i > 0 && { borderTopWidth: 1, borderColor: color.borderSoft }]}>
                <Icon name={f.icon} size={22} tint={f.tint} />
                <View style={{ flex: 1, gap: 2 }}>
                  <H header={false} numberOfLines={1}>{f.title}</H>
                  <T size={14} tone="muted" numberOfLines={1}>{f.detail}</T>
                </View>
              </Row>
            ))}
          </Panel>
        )}
        {onShareChampion && <Button kind="outline" title="Share the quarter’s champion" icon={<Icon name="trophy" size={18} tint={color.lime} />} onPress={onShareChampion} />}
        <ShareButton kind="primary" small={false} title="Share result" onPress={onShare} />
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 90 },
  fact: { minHeight: 68, paddingHorizontal: 16, paddingVertical: 10 },
})
