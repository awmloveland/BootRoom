import { GUIDES } from '@/components/guides/guides'
import { router, useLocalSearchParams } from 'expo-router'
import { useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { GuideCard, topicTint } from '~/guides/GuideCard'
import { color, Label, Screen, type ScrollHandle, T } from '~/ui'
import { SkyCta } from '~/ui/Widget'

/** One guide (components/guides/GuideArticle.tsx). */
export default function GuidePage() {
  const { guide: slug } = useLocalSearchParams<{ guide: string }>()
  const scroll = useRef<ScrollHandle>(null)
  // Where each section starts, so the contents list can jump to it.
  const tops = useRef<Record<string, number>>({})
  const guide = GUIDES.find((g) => g.slug === slug)
  if (!guide) return <Screen><T>That guide does not exist.</T></Screen>

  return (
    <Screen scrollRef={scroll}>
      <View style={{ gap: 14, paddingTop: 8, paddingBottom: 20 }}>
        <Label size={11} style={{ color: topicTint(guide) }}>{guide.topic}</Label>
        <T accessibilityRole="header" weight="heading" tone="text" size={36} style={{ letterSpacing: -1.25, lineHeight: 38 }}>{guide.title}</T>
        <T size={18} tone="text3" style={{ lineHeight: 29 }}>{guide.intro}</T>
      </View>

      <View style={s.contents}>
        <Label size={12} track={0.1} tone="muted" style={{ marginBottom: 8 }}>In this guide</Label>
        {guide.sections.map(({ title }) => (
          <Pressable key={title} accessibilityRole="link" onPress={() => scroll.current?.scrollTo({ y: tops.current[title] ?? 0 })} style={s.link}>
            <T tone="text3" style={{ lineHeight: 20 }}>{title}</T>
          </Pressable>
        ))}
      </View>

      {guide.sections.map(({ title, body }) => (
        <View key={title} onLayout={(e) => { tops.current[title] = e.nativeEvent.layout.y }} style={{ gap: 18, paddingTop: 28 }}>
          <T accessibilityRole="header" weight="heading" tone="text" size={25} style={{ letterSpacing: -0.6, lineHeight: 29 }}>{title}</T>
          {body}
        </View>
      ))}

      <View style={{ marginTop: 32 }}><SkyCta title={guide.cta.title} body={guide.cta.body} button="Start your league" onPress={() => router.push('/new')} /></View>

      <T accessibilityRole="header" weight="heading" tone="text" size={25} style={{ letterSpacing: -0.6, marginTop: 28, marginBottom: 8 }}>More guides</T>
      {GUIDES.filter((other) => other.slug !== guide.slug).map((other) => <GuideCard key={other.slug} guide={other} />)}
    </Screen>
  )
}

const s = StyleSheet.create({
  contents: { borderTopWidth: 1, borderColor: color.borderSoft, paddingTop: 28 },
  link: { minHeight: 44, justifyContent: 'center', paddingVertical: 8, borderTopWidth: 1, borderColor: color.borderSoft },
})
