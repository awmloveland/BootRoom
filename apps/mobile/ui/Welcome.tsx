// The first thing anyone sees: the ball and the name while the app gets ready,
// which for someone new then move up to make room for the welcome.
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { ActivityIndicator, Animated, Easing, StyleSheet, useAnimatedValue, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Ellipse, G, LinearGradient, Path, Stop } from 'react-native-svg'
import { color, H, Label, Num, Row, T } from '~/ui'
import { CornerLight, Logo, TallButton } from '~/ui/Brand'
import { Frost } from '~/ui/Page'

const BALL = 112
const SMALL_BALL = 34
const NAME = 30
const NAME_WIDTH = 220

/** `ready` once we know there is nobody signed in. Until then this is the loading screen. */
export function Welcome({ ready }: { ready: boolean }) {
  const { width, height } = useWindowDimensions()
  const insets = useSafeAreaInsets()
  const move = useAnimatedValue(0)
  const [slow, setSlow] = useState(false)
  const [arrived, setArrived] = useState(false)

  useEffect(() => {
    if (!ready) {
      const timer = setTimeout(() => setSlow(true), 3000)
      return () => clearTimeout(timer)
    }
    const glide = Animated.timing(move, { toValue: 1, duration: 620, delay: 350, easing: Easing.inOut(Easing.cubic), useNativeDriver: true })
    glide.start(() => setArrived(true))
    return () => glide.stop()
  }, [ready, move])

  const middle = height * 0.45
  const top = insets.top + 7
  const go = (from: number, to: number) => move.interpolate({ inputRange: [0, 1], outputRange: [from, to] })
  const leaving = move.interpolate({ inputRange: [0, 0.35], outputRange: [1, 0], extrapolate: 'clamp' })
  const arriving = move.interpolate({ inputRange: [0.6, 1], outputRange: [0, 1], extrapolate: 'clamp' })
  const nameScale = 18 / NAME

  return (
    <View style={{ flex: 1, backgroundColor: color.bg }}>
      <CornerLight />
      <Animated.View style={{ flex: 1, opacity: arriving }} pointerEvents={arrived ? 'auto' : 'none'} accessibilityElementsHidden={!arrived} importantForAccessibility={arrived ? 'auto' : 'no-hide-descendants'}>
        <Pitch />
        <View style={{ flex: 1 }} />
        <View style={{ paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
          <H size={40} maxFontSizeMultiplier={1.15} style={{ lineHeight: 41, letterSpacing: -1.8 }}>{'Results, stats\nand fair teams.'}</H>
          <T size={16} tone="muted" style={{ marginTop: 11, marginBottom: 20 }}>For your weekly game. Free while in beta.</T>
          <TallButton title="Get started" arrow onPress={() => router.push('/onboarding')} />
          <TallButton title="I already have an account" outline onPress={() => router.push('/sign-in')} style={{ marginTop: 10 }} />
        </View>
      </Animated.View>

      <View pointerEvents="none" style={StyleSheet.absoluteFill}>
        <Animated.View style={[s.ball, { transform: [
          { translateX: go((width - BALL) / 2, 20) }, { translateY: go(middle - BALL / 2, top) }, { scale: go(1, SMALL_BALL / BALL) },
        ] }]}>
          <Logo size={BALL} />
        </Animated.View>
        <Animated.View accessible accessibilityLabel="Craft Football" style={[s.name, { transform: [
          { translateX: go((width - NAME_WIDTH) / 2, 64 - ((NAME_WIDTH - 190) / 2) * nameScale) }, { translateY: go(middle + BALL / 2 + 22, top + (SMALL_BALL - 36 * nameScale) / 2) }, { scale: go(1, nameScale) },
        ] }]}>
          <H header={false} size={NAME} allowFontScaling={false} style={{ lineHeight: 36, letterSpacing: -0.6, textAlign: 'center' }}>Craft Football</H>
        </Animated.View>
        <Animated.View style={{ opacity: leaving }}>
          <T size={17} tone="muted" center style={[s.wide, { top: middle + BALL / 2 + 68 }]}>Your weekly game, sorted.</T>
          <View style={[s.wide, { top: height - insets.bottom - 110, gap: 14 }]}>
            <ActivityIndicator color={color.sky} />
            <T size={15} tone="muted" center accessibilityLiveRegion="polite">{slow ? 'Getting your league ready' : ' '}</T>
          </View>
        </Animated.View>
      </View>
    </View>
  )
}

/** x, y and size on a page 402 wide. */
const PLAYERS: [string, 'A' | 'B', number, number, number][] = [
  ['JE', 'A', 144, 202, 28], ['EK', 'B', 230, 202, 28], ['RS', 'A', 99, 240, 34], ['SO', 'B', 269, 240, 34],
  ['CS', 'A', 38, 342, 44], ['NW', 'B', 320, 342, 44], ['PN', 'A', 117, 396, 50], ['AM', 'B', 235, 396, 50],
]

function Pitch() {
  const { width, height } = useWindowDimensions()
  // Smaller phones have less room above the words.
  const scale = Math.min(width / 402, (height - 300) / 574)
  return (
    <View accessible accessibilityLabel="Example: eight players on a pitch. Full time, Team A won by 2." pointerEvents="none"
      style={{ position: 'absolute', top: 0, left: (width - 402) / 2, width: 402, height: 600, transformOrigin: 'top center', transform: [{ scale }] }}>
      <Svg width={402} height={384} viewBox="0 0 402 336" preserveAspectRatio="none" style={{ position: 'absolute', top: 96, opacity: 0.75 }}>
        <Defs>
          <LinearGradient id="turf" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#0d2c48" />
            <Stop offset="0.75" stopColor={color.surface} stopOpacity={0} />
          </LinearGradient>
          <LinearGradient id="lines" x1="0" y1="110" x2="0" y2="336" gradientUnits="userSpaceOnUse">
            <Stop offset="0" stopColor={color.skyLight} stopOpacity={0.6} />
            <Stop offset="0.6" stopColor={color.skyLight} stopOpacity={0.6} />
            <Stop offset="1" stopColor={color.skyLight} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Path d="M104 110 L298 110 L440 420 L-38 420 Z" fill="url(#turf)" />
        <G fill="none" stroke="url(#lines)" strokeWidth={2}>
          <Path d="M104 110 L298 110 L440 420 L-38 420 Z" />
          <Path d="M48 232 L354 232" />
          <Ellipse cx={201} cy={232} rx={62} ry={27} />
          <Path d="M156 110 L150 134 L252 134 L246 110" />
        </G>
      </Svg>
      {PLAYERS.map(([who, team, x, y, size]) => (
        <View key={who} style={{ position: 'absolute', left: x, top: y, alignItems: 'center' }}>
          <View style={[s.player, { width: size, height: size, borderRadius: size / 2, backgroundColor: team === 'A' ? color.sky : color.violet }]}>
            <T weight="mono" size={size * 0.34} tone="skyInk" allowFontScaling={false}>{who}</T>
          </View>
          <View style={{ width: size * 0.8, height: 6, marginTop: 4, borderRadius: 3, backgroundColor: 'rgba(0,0,0,.45)' }} />
        </View>
      ))}
      <View style={s.score}>
        <Frost />
        <Label size={10} tone="lime" allowFontScaling={false}>Full time</Label>
        <Row gap={10}>
          <Num size={34} tone="lime" allowFontScaling={false}>+2</Num>
          <H header={false} size={17} tone="skyLight" allowFontScaling={false}>Team A won</H>
        </Row>
      </View>
    </View>
  )
}

const s = StyleSheet.create({
  ball: { position: 'absolute', width: BALL, height: BALL, transformOrigin: 'top left' },
  name: { position: 'absolute', width: NAME_WIDTH, transformOrigin: 'top left' },
  wide: { position: 'absolute', left: 0, right: 0 },
  player: { borderWidth: 2, borderColor: 'rgba(244,249,255,.85)', alignItems: 'center', justifyContent: 'center', boxShadow: '0 8px 18px rgba(0,0,0,.5)' },
  score: { position: 'absolute', left: 101, top: 286, width: 200, alignItems: 'center', gap: 5, paddingVertical: 12, borderRadius: 16, overflow: 'hidden', borderWidth: 0.5, borderColor: color.glassLine, backgroundColor: 'rgba(14,26,42,.8)' },
})
