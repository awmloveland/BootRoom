import type { Guide } from '@/components/guides/types'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { color, Label, radius, T } from '~/ui'

/** The guides name their topic's colour as a Tailwind class: text-[#bef264]. */
export const topicTint = (guide: Guide) => /#[0-9a-f]{6}/i.exec(guide.topicClass)?.[0] ?? color.skyLight

/** A guide's picture, topic, title and summary (components/guides/GuideCard.tsx). */
export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={guide.title} onPress={() => router.push(`/guides/${guide.slug}`)} style={({ pressed }) => [s.card, pressed && { borderColor: color.borderActive }]}>
      <View style={s.picture}>{guide.picture}</View>
      <View style={{ paddingHorizontal: 20, paddingTop: 22, paddingBottom: 26, gap: 10 }}>
        <Label size={11} style={{ color: topicTint(guide) }}>{guide.topic}</Label>
        <T weight="heading" tone="text" size={23} style={{ letterSpacing: -0.6, lineHeight: 28 }}>{guide.title}</T>
        <T size={15} tone="muted" style={{ lineHeight: 24 }}>{guide.summary}</T>
      </View>
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: { marginTop: 8, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  picture: { borderBottomWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 20, paddingVertical: 22 },
})
