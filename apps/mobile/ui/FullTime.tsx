// Shown once, straight after a result is saved. A win lands with confetti in
// the winners' colours, a quarter's last game gets the most, a draw settles quietly.
import { getMarginBarWidth } from '@/lib/standings'
import type { Week } from '@/lib/types'
import { useEffect, useState } from 'react'
import { AccessibilityInfo, Animated, Easing, Platform, StyleSheet, useAnimatedValue, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { haptic } from '~/lib/haptics'
import { Button, color, H, Icon, type IconName, Label, Num, Panel, Row, ShareButton, T } from '~/ui'
import { DotField, Glow } from '~/ui/Glow'
import { RoundButton, useHeaderTop } from '~/ui/Page'

export interface Fact { icon: IconName; tint: string; title: string; detail: string }

const BAR = 240
/** When each part arrives, in milliseconds. Everything to read is in place within about two seconds. */
const BEAT = { lands: 220, headline: 420, bar: 620, facts: 1000, fact: 1150, apart: 220 }
const native = Platform.OS !== 'web'

export function FullTime({ week, facts, quarter, onShare, onShareChampion, onClose }: {
  week: Week; facts: Fact[]
  /** The quarter this result finished. */
  quarter: number | null; onShare: () => void
  onShareChampion?: () => void; onClose: () => void
}) {
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  const margin = week.goal_difference ?? 0
  const width = getMarginBarWidth(week.winner, margin)
  const headline = week.status === 'dnf' ? 'Didn’t finish' : week.winner === 'draw' ? 'All square' : `${week.winner === 'teamA' ? 'Team A' : 'Team B'} won`
  const decided = week.winner === 'teamA' || week.winner === 'teamB'
  const animated = week.winner !== null

  const number = useAnimatedValue(animated ? 0 : 1)
  const title = useAnimatedValue(animated ? 0 : 1)
  const bar = useAnimatedValue(animated ? 0 : 1)
  const panel = useAnimatedValue(animated ? 0 : 1)
  const [rows] = useState(() => facts.map(() => new Animated.Value(animated ? 0 : 1)))
  const fall = useAnimatedValue(0)
  const [confetti, setConfetti] = useState(false)
  /** The middle of the number, which the confetti bursts from behind. */
  const [burst, setBurst] = useState<number | null>(null)

  useEffect(() => {
    if (!animated) return
    const all = [number, title, bar, panel, ...rows]
    let running: Animated.CompositeAnimation | null = null
    let left = false
    const taps: ReturnType<typeof setTimeout>[] = []
    const tap = (delay: number, play: () => void) => { taps.push(setTimeout(play, delay)) }
    const move = (value: Animated.Value, delay: number, duration = 380, easing = Easing.out(Easing.cubic)) =>
      Animated.timing(value, { toValue: 1, delay, duration, easing, useNativeDriver: native })
    AccessibilityInfo.isReduceMotionEnabled().catch(() => false).then((reduce) => {
      if (left) return
      if (reduce) {
        all.forEach((value) => value.setValue(1))
        if (decided) haptic.heavy()
        else haptic.soft()
        return
      }
      setConfetti(decided)
      running = Animated.parallel([
        move(number, 0, BEAT.lands + 160, Easing.linear),
        move(title, decided ? BEAT.headline : 0),
        move(bar, decided ? BEAT.bar : 300, 620, Easing.inOut(Easing.cubic)),
        move(panel, BEAT.facts),
        ...rows.map((value, i) => move(value, BEAT.fact + i * BEAT.apart)),
        move(fall, BEAT.lands - 40, 3400, Easing.linear),
      ])
      running.start(() => setConfetti(false))
      if (!decided) return tap(300, haptic.soft)
      tap(BEAT.lands, haptic.heavy)
      rows.forEach((_, i) => tap(BEAT.fact + i * BEAT.apart, i === 0 && quarter !== null ? haptic.champion : haptic.light))
    })
    return () => { left = true; taps.forEach(clearTimeout); running?.stop() }
  }, [animated, decided, quarter, number, title, bar, panel, rows, fall])

  const rise = (value: Animated.Value) => ({ opacity: value, transform: [{ translateY: value.interpolate({ inputRange: [0, 1], outputRange: [22, 0] }) }] })
  // Falls in from twice its size, lands a touch too small, and settles.
  const slam = {
    opacity: number.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] }),
    transform: [{ scale: number.interpolate({ inputRange: [0, 0.25, 0.58, 0.78, 1], outputRange: [2.4, 1.75, 0.92, 1.04, 1] }) }],
  }

  return (
    <View style={s.page}>
      <DotField />
      <Glow spots={[{ tint: decided ? color.lime : color.sky, opacity: 0.1, x: '50%', y: '32%', r: '45%' }]} />
      <View style={{ position: 'absolute', top, left: 16, zIndex: 2 }}><RoundButton icon="x" label="Close" onPress={onClose} /></View>
      <View accessible accessibilityLiveRegion="polite" style={s.middle}>
        <Label size={13} track={0.14}>{`Full time · Week ${week.week}`}</Label>
        {decided && <Animated.View onLayout={({ nativeEvent: { layout } }) => setBurst(layout.y + layout.height / 2)} style={slam}><Num size={124} tone="lime" maxFontSizeMultiplier={1} style={{ lineHeight: 140, letterSpacing: -11, paddingRight: 11 }}>{`+${margin}`}</Num></Animated.View>}
        <Animated.View style={rise(title)}>
          <H size={decided ? 28 : 40} tone={week.winner === 'teamA' ? 'skyLight' : week.winner === 'teamB' ? 'violetLight' : 'text'}>{headline}</H>
        </Animated.View>
        {week.winner && (
          <Animated.View style={[s.bar, { opacity: title }]}>
            <Animated.View style={[s.barA, { transform: [{ translateX: bar.interpolate({ inputRange: [0, 1], outputRange: [-BAR / 2, BAR * (width / 100 - 1)] }) }] }]} />
          </Animated.View>
        )}
      </View>
      <View style={{ paddingHorizontal: 16, paddingBottom: Math.max(insets.bottom, 12) + 4, gap: 14 }}>
        {facts.length > 0 && (
          <Animated.View style={rise(panel)}>
            <Panel>
              {facts.map((f, i) => (
                <Animated.View key={f.title} style={[i > 0 && { borderTopWidth: 1, borderColor: color.borderSoft }, rise(rows[i])]}>
                  <Row gap={12} style={s.fact}>
                    <Icon name={f.icon} size={22} tint={f.tint} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <H header={false} numberOfLines={1}>{f.title}</H>
                      <T size={14} tone="muted" numberOfLines={1}>{f.detail}</T>
                    </View>
                  </Row>
                </Animated.View>
              ))}
            </Panel>
          </Animated.View>
        )}
        {onShareChampion && <Button kind="outline" title={`Share the Q${quarter} champion`} icon="trophy" onPress={onShareChampion} />}
        <ShareButton kind="primary" small={false} title="Share result" onPress={onShare} />
      </View>
      {confetti && burst !== null && <Confetti fall={fall} burst={burst} big={quarter !== null} tints={quarter !== null ? [color.lime, color.sky, color.violet, color.text] : week.winner === 'teamA' ? [color.sky, color.skyLight, color.lime, color.text] : [color.violet, color.violetLight, color.lime, color.text]} />}
    </View>
  )
}

const between = (from: number, to: number) => from + Math.random() * (to - from)

/** Bursts from behind the number, and for a champion from both sides too, then drifts down and fades. */
function Confetti({ fall, burst, tints, big }: { fall: Animated.Value; burst: number; tints: string[]; big: boolean }) {
  const { width, height } = useWindowDimensions()
  const [pieces] = useState(() => Array.from({ length: big ? 90 : 54 }, (_, i) => {
    const from = big ? i % 3 : 2
    return {
      left: from === 0 ? 0 : from === 1 ? width : width / 2,
      top: from === 2 ? burst : height * 0.55,
      // Sides fire inwards, the middle fires all round.
      x: from === 0 ? between(20, width * 0.85) : from === 1 ? -between(20, width * 0.85) : between(-width * 0.5, width * 0.5),
      y: from === 2 ? between(-200, 80) : between(-height * 0.5, -40),
      size: between(6, 9), long: between(0.8, 1.7), round: i % 5 === 0, tint: tints[i % tints.length], spin: between(-260, 260),
      start: between(0, 0.05),
    }
  }))
  return (
    <View pointerEvents="none" accessible={false} importantForAccessibility="no-hide-descendants" style={[StyleSheet.absoluteFill, { overflow: 'hidden' }]}>
      {pieces.map((p, i) => {
        const { start } = p
        const at = [0, start + 0.001, start + 0.09, start + 0.2, 0.62, 1]
        const path = (to: number[]) => fall.interpolate({ inputRange: at, outputRange: to })
        return (
          <Animated.View key={i} style={{
            position: 'absolute', left: p.left, top: p.top, width: p.size, height: p.round ? p.size : p.size * p.long, borderRadius: p.round ? p.size : 2, backgroundColor: p.tint,
            opacity: path([0, 1, 1, 1, 1, 0]),
            transform: [
              { translateX: path([0, 0, p.x * 0.75, p.x, p.x * 1.1, p.x * 1.2]) },
              { translateY: path([0, 0, p.y * 0.85, p.y, p.y + 260, p.y + 620]) },
              { rotate: fall.interpolate({ inputRange: [0, 1], outputRange: ['0deg', `${p.spin * 4}deg`] }) },
              { scaleY: path([1, 1, -1, 1, -1, 1]) },
            ],
          }} />
        )
      })}
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  middle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6, paddingTop: 90 },
  bar: { width: BAR, height: 12, marginTop: 14, borderRadius: 3, overflow: 'hidden', backgroundColor: color.violet },
  barA: { width: BAR, height: 12, backgroundColor: color.sky, borderRightWidth: 2, borderColor: color.bg },
  fact: { minHeight: 68, paddingHorizontal: 16, paddingVertical: 10 },
})
