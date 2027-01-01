// What the pages before a league share: the coloured light at the top, the name, and the tall buttons.
import { Image, Pressable, StyleSheet, useWindowDimensions, View, type StyleProp, type ViewStyle } from 'react-native'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { color, H, Icon, Row, T } from '~/ui'

/** Sky light in one top corner and violet in the other. */
export function CornerLight() {
  const { width } = useWindowDimensions()
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Svg width={width} height={240}>
        <Defs>
          {[['light-a', color.sky], ['light-b', color.violet]].map(([id, tint]) => (
            <RadialGradient key={id} id={id} cx="50%" cy="50%" r="50%">
              <Stop offset="0" stopColor={tint} stopOpacity={0.34} />
              <Stop offset="1" stopColor={tint} stopOpacity={0} />
            </RadialGradient>
          ))}
        </Defs>
        <Ellipse cx={0} cy={0} rx={302} ry={238} fill="url(#light-a)" />
        <Ellipse cx={width} cy={0} rx={302} ry={238} fill="url(#light-b)" />
      </Svg>
    </View>
  )
}

export function Logo({ size }: { size: number }) {
  return <Image source={require('../assets/logo-large.png')} accessibilityIgnoresInvertColors accessible={false} style={{ width: size, height: size }} />
}

export function Brand({ size = 28 }: { size?: number }) {
  return (
    <Row gap={10}>
      <Logo size={size} />
      <H header={false} size={size * 0.53 + 1} maxFontSizeMultiplier={1.1}>Craft Football</H>
    </Row>
  )
}

/** The one thing to do next, or the quieter way round it. */
export function TallButton({ title, onPress, outline, arrow, style }: { title: string; onPress: () => void; outline?: boolean; arrow?: boolean; style?: StyleProp<ViewStyle> }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.tall, outline ? s.outline : s.solid, pressed && { opacity: 0.8 }, style]}>
      <T weight="heading" size={17} tone={outline ? 'text' : 'skyInk'} maxFontSizeMultiplier={1.3} style={{ letterSpacing: -0.17 }}>{title}</T>
      {arrow && <Icon name="arrow-right" size={20} tint={color.skyInk} stroke={2.3} />}
    </Pressable>
  )
}

const s = StyleSheet.create({
  tall: { minHeight: 56, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, paddingHorizontal: 20 },
  solid: { backgroundColor: color.sky, experimental_backgroundImage: 'linear-gradient(180deg, #7dd3fc, #38bdf8 55%)', boxShadow: '0 12px 30px rgba(56,189,248,.32)' },
  outline: { borderWidth: 1.5, borderColor: '#3b5f8f', backgroundColor: 'rgba(12,23,40,.9)' },
})
