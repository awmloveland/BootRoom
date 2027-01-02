// What the pages before a league share: the coloured light at the top, the name, and their layout.
import { Image, KeyboardAvoidingView, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, Ellipse, RadialGradient, Stop } from 'react-native-svg'
import { color, H, Row } from '~/ui'
import { goBack, RoundButton, useHeaderTop } from '~/ui/Page'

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

/** A page before any league: the name between a back button and `right`, a big title, and `footer` held at the bottom. */
export function FrontPage({ title, back = true, right, children, footer }: {
  title: string; back?: boolean | (() => void); right?: React.ReactNode; children: React.ReactNode; footer?: React.ReactNode
}) {
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}><CornerLight /></View>
        <View style={{ height: 44, marginTop: top, alignItems: 'center', justifyContent: 'center' }}>
          {back ? <View style={{ position: 'absolute', left: 0 }}><RoundButton icon="chevron-left" label="Back" onPress={typeof back === 'function' ? back : goBack} /></View> : null}
          <Brand />
          {right ? <View style={{ position: 'absolute', right: 0 }}>{right}</View> : null}
        </View>
        <H size={34} maxFontSizeMultiplier={1.2} style={{ lineHeight: 36, letterSpacing: -1.36, marginTop: 26 }}>{title}</H>
        {children}
        {footer ? <><View style={{ flex: 1, minHeight: 20 }} />{footer}</> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
