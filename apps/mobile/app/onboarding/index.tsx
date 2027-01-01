// Three pages on what the app does. Skippable, and only seen from the welcome.
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { alpha, Avatar, color, H, Icon, Label, Num, Panel, radius, Row, T } from '~/ui'
import { CornerLight, TallButton } from '~/ui/Brand'
import { useHeaderTop } from '~/ui/Page'
import { TableHead, TableRows } from '~/ui/QuarterTable'
import { FaceOff } from '~/ui/TeamList'
import { SplitBar } from '~/ui/Widget'

const STEPS = [
  { title: 'Fair teams in seconds', text: 'Tick who’s playing. We split them into two even sides, based on form and results.', picture: Teams, alt: 'Example: seven names become two even teams.' },
  { title: 'Every result counts', text: 'Say who won and we do the rest: tables, form, records, and a champion each quarter.', picture: Results, alt: 'Example: a result, the table it makes, and a quarter’s champion.' },
  { title: 'No more chasing', text: 'If you run the game, tick people off as they pay and send one reminder to the group.', picture: Money, alt: 'Example: £20 still to collect, and a reminder message.' },
]
const ART = 444

export default function Onboarding() {
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  const { width, height } = useWindowDimensions()
  const [at, setAt] = useState(0)
  const step = STEPS[at]
  const last = at === STEPS.length - 1
  const choose = () => router.replace('/onboarding/choose')
  // The pictures are drawn for a 402 wide phone and shrink to fit shorter ones.
  const room = height - top - 50 - 300 - Math.max(insets.bottom, 12)
  const scale = Math.max(0.4, Math.min(1.1, width / 402, room / ART))
  const Picture = step.picture

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <CornerLight />
      <Row gap={14} style={{ marginTop: top + 2, paddingLeft: 20, paddingRight: 12 }}>
        <View accessible accessibilityRole="progressbar" accessibilityLabel={`Step ${at + 1} of ${STEPS.length}`} style={{ flex: 1, flexDirection: 'row', gap: 6 }}>
          {STEPS.map((_, i) => (
            <Pressable key={i} disabled={i >= at} onPress={() => setAt(i)} hitSlop={{ top: 18, bottom: 18 }} style={[s.bar, i <= at && { backgroundColor: color.sky }]} />
          ))}
        </View>
        <Pressable accessibilityRole="button" onPress={choose} style={{ minHeight: 44, paddingHorizontal: 8, justifyContent: 'center' }}>
          <T weight="heading" size={16} tone="text3" maxFontSizeMultiplier={1.2}>Skip</T>
        </Pressable>
      </Row>
      <View style={{ height: ART * scale + 12, overflow: 'visible' }}>
        <View key={at} accessible accessibilityLabel={step.alt} pointerEvents="none"
          style={{ position: 'absolute', top: 12, left: (width - 402) / 2, width: 402, height: ART, transformOrigin: 'top center', transform: [{ scale }] }}>
          <Picture />
        </View>
      </View>
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1, justifyContent: 'flex-end', paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 8 }}>
        <View accessibilityLiveRegion="polite">
          <Label size={11} tone="lime" style={{ marginBottom: 10 }}>{`Step ${at + 1} of ${STEPS.length}`}</Label>
          <H size={35} maxFontSizeMultiplier={1.15} style={{ lineHeight: 37, letterSpacing: -1.4 }}>{step.title}</H>
          <T size={16.5} tone="muted" style={{ lineHeight: 24, minHeight: 48, marginTop: 11, marginBottom: 24 }}>{step.text}</T>
        </View>
        <TallButton title={last ? 'Choose how to start' : 'Next'} arrow onPress={last ? choose : () => setAt(at + 1)} />
      </ScrollView>
    </View>
  )
}

const NAMES: [string, number, number, number][] = [
  ['Jamie', 28, 8, -7], ['Ellie', 116, 0, 4], ['Rav', 206, 10, -4], ['Sam', 282, 2, 8], ['Callum', 52, 56, 5], ['Nathan', 158, 52, -5], ['Priya', 262, 58, 6],
]

function Teams() {
  return (
    <>
      {NAMES.map(([name, left, top, turn]) => (
        <View key={name} style={[s.name, { left, top, transform: [{ rotate: `${turn}deg` }] }]}><T weight="medium" size={14} tone="text3" allowFontScaling={false}>{name}</T></View>
      ))}
      <View style={[s.card, { left: 20, right: 20, top: 124, paddingHorizontal: 16, paddingTop: 30, paddingBottom: 18 }]}>
        <FaceOff teamA={['Jamie Ellis', 'Rav Singh', 'Callum Shaw', 'Priya Nair']} teamB={['Ellie Knight', 'Sam Okafor', 'Nathan Wright', 'Alex Miller']}
          ratingA={41.2} ratingB={40.9} winner={null} goalkeepers={[]} me="Jamie Ellis" />
        <View style={{ marginTop: 16, marginBottom: 9 }}><SplitBar height={9} parts={[{ value: 1, tint: color.sky }, { value: 1, tint: color.violet }]} /></View>
        <Row style={{ justifyContent: 'space-between' }}><Num size={14} tone="skyLight">50%</Num><Label size={11} tone="lime">Even match</Label><Num size={14} tone="violetLight">50%</Num></Row>
      </View>
      <View style={s.shuffle}><View style={s.shuffleBall}><Icon name="shuffle" size={21} tint={color.skyInk} stroke={2.3} /></View></View>
    </>
  )
}

const entry = (name: string, played: number, won: number, drew: number, lost: number) => ({ name, played, won, drew, lost, points: won * 3 + drew, goalDiff: 0 })
const TABLE = [entry('Nathan Wright', 9, 4, 4, 1), entry('Jamie Ellis', 8, 4, 3, 1), entry('Priya Nair', 7, 3, 3, 1), entry('Ellie Knight', 5, 3, 2, 0)].map((e, i) => ({ entry: e, rank: i + 1 }))

function Results() {
  return (
    <>
      <View style={[s.card, { left: 20, right: 64, top: 4, padding: 16, transform: [{ rotate: '-3deg' }] }]}>
        <Row>
          <View style={{ flex: 1, gap: 4 }}><Label size={10}>Week 23</Label><H header={false} size={21} tone="skyLight">Team A won</H></View>
          <Num size={38} tone="lime">+2</Num>
        </Row>
        <View style={{ marginTop: 14 }}><SplitBar height={9} parts={[{ value: 64, tint: color.sky }, { value: 36, tint: color.violet }]} /></View>
      </View>
      <View style={{ position: 'absolute', left: 34, right: 20, top: 128 }}>
        <Panel title="Q2 table" right="3 games left" style={s.shadow}><TableHead /><TableRows rows={TABLE} highlight="Jamie Ellis" /></Panel>
      </View>
      <Row gap={13} style={[s.card, s.champion]}>
        <View style={s.trophy}><Icon name="trophy" size={21} tint={color.lime} /></View>
        <View style={{ gap: 3 }}><Label size={10} tone="lime">Q1 champion</Label><H header={false} size={19}>Ellie Knight</H></View>
      </Row>
    </>
  )
}

function Money() {
  return (
    <>
      <View style={[s.card, { left: 20, right: 20, top: 10 }]}>
        <View style={{ padding: 16 }}>
          <Label size={11}>Still to collect</Label>
          <Row style={{ alignItems: 'flex-end', marginTop: 6 }}><H header={false} size={46} style={{ flex: 1, lineHeight: 50 }}>£20</H><Label size={11} tone="lime">£130 in</Label></Row>
          <View style={s.track}><View style={{ width: '86.7%', height: 9, backgroundColor: color.lime }} /></View>
        </View>
        {[['Ellie Knight', '£5', true], ['Sam Okafor', '£5', true], ['Marcus Reid', '£10', false]].map(([name, cost, paid]) => (
          <Row key={String(name)} gap={12} style={{ minHeight: 56, paddingHorizontal: 16, borderTopWidth: 1, borderColor: color.borderSoft }}>
            <Avatar name={String(name)} size={38} />
            <H header={false} size={15} style={{ flex: 1 }}>{name}</H>
            <H header={false} size={18} tone={paid ? 'muted' : 'text'}>{cost}</H>
            <View style={[s.tick, paid ? { backgroundColor: color.lime, borderColor: color.lime } : null]}><Icon name="check" size={15} tint={paid ? color.limeInk : color.muted} stroke={3} /></View>
          </Row>
        ))}
      </View>
      <View style={s.message}><T size={15.5} style={{ color: '#e6f5ff', lineHeight: 22 }}>Pitch fees: Marcus £10, Dylan £5, Priya £5. Cheers!</T></View>
    </>
  )
}

const SHADOW = '0 24px 54px rgba(0,0,0,.55)'
const s = StyleSheet.create({
  bar: { flex: 1, height: 5, borderRadius: 3, backgroundColor: 'rgba(200,215,240,.2)' },
  name: { position: 'absolute', height: 34, justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: 17, backgroundColor: color.surface2, paddingHorizontal: 13 },
  card: { position: 'absolute', borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: SHADOW },
  shadow: { boxShadow: SHADOW },
  shuffle: { position: 'absolute', left: 171, top: 94, width: 60, height: 60, borderRadius: 30, padding: 8, backgroundColor: alpha(color.sky, 16) },
  shuffleBall: { flex: 1, borderRadius: 22, backgroundColor: color.sky, alignItems: 'center', justifyContent: 'center' },
  champion: { left: 20, right: 78, top: 364, paddingHorizontal: 16, paddingVertical: 13, borderColor: alpha(color.lime, 45), backgroundColor: '#14241f', transform: [{ rotate: '2deg' }] },
  trophy: { width: 44, height: 44, borderRadius: 13, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  track: { height: 9, borderRadius: 5, overflow: 'hidden', backgroundColor: 'rgba(120,120,128,.28)', marginTop: 14 },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
  message: { position: 'absolute', left: 78, right: 20, top: 334, paddingHorizontal: 16, paddingVertical: 13, borderWidth: 1, borderColor: alpha(color.sky, 40), borderRadius: 18, borderBottomRightRadius: 5, backgroundColor: '#123a55', boxShadow: SHADOW },
})
