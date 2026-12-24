// The website's decorative backgrounds, drawn with react-native-svg.
import { useId } from 'react'
import { StyleSheet, View } from 'react-native'
import Svg, { Circle, Defs, LinearGradient, Pattern, RadialGradient, Rect, Stop } from 'react-native-svg'
import { color } from './theme'

const FIELD_HEIGHT = 520

/** The faint dots behind the top of every page (app/layout.tsx), fading into the background. */
export function DotField() {
  return (
    <View pointerEvents="none" style={s.field}>
      <Svg width="100%" height={FIELD_HEIGHT}>
        <Defs>
          <Pattern id="dots" width={24} height={24} patternUnits="userSpaceOnUse">
            <Circle cx={12} cy={12} r={1.4} fill="#16283f" />
          </Pattern>
          <LinearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={color.bg} stopOpacity={0} />
            <Stop offset="1" stopColor={color.bg} stopOpacity={1} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dots)" />
        <Rect width="100%" height="100%" fill="url(#fade)" />
      </Svg>
    </View>
  )
}

export interface GlowSpot { tint: string; opacity: number; x: string; y: string; r: string }

/** Soft coloured light in a card's corners. The card must clip its overflow. */
export function Glow({ spots }: { spots: GlowSpot[] }) {
  const id = useId()
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          {spots.map((spot, i) => (
            <RadialGradient key={i} id={`${id}${i}`} cx={spot.x} cy={spot.y} r={spot.r}>
              <Stop offset="0" stopColor={spot.tint} stopOpacity={spot.opacity} />
              <Stop offset="1" stopColor={spot.tint} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        {spots.map((_, i) => <Rect key={i} width="100%" height="100%" fill={`url(#${id}${i})`} />)}
      </Svg>
    </View>
  )
}

/** A colour washing in from the left edge and gone by 55%. */
export function Wash({ tint, opacity = 0.12 }: { tint: string; opacity?: number }) {
  const id = useId()
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={tint} stopOpacity={opacity} />
            <Stop offset="0.55" stopColor={tint} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  )
}

const s = StyleSheet.create({
  field: { position: 'absolute', top: 0, left: 0, right: 0, height: FIELD_HEIGHT },
})
