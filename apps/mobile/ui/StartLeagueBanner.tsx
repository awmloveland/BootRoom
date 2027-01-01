import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { color, H, radius, T } from '~/ui'

/** Closes each league page for people outside the league. */
export function StartLeagueBanner() {
  return (
    <View style={s.start}>
      <View style={{ gap: 10 }}>
        <H size={30} tone="skyInk" style={{ lineHeight: 32 }}>Run your own game?</H>
        <T size={15} style={{ color: '#0b2a3f', lineHeight: 22 }}>Fair teams, results and tables for your league. Free while in beta.</T>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/new')} style={({ pressed }) => [s.button, pressed && { backgroundColor: color.surface3 }]}>
        <T weight="heading" size={16} tone="text">Start a league</T>
      </Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  start: { marginTop: 12, gap: 20, borderRadius: radius.card, backgroundColor: color.sky, paddingHorizontal: 20, paddingVertical: 26 },
  button: { height: 48, borderRadius: radius.control, backgroundColor: color.skyInk, alignItems: 'center', justifyContent: 'center' },
})
