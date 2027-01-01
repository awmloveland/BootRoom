import { GUIDES } from '@/components/guides/guides'
import { router } from 'expo-router'
import { View } from 'react-native'
import { GuideCard } from '~/guides/GuideCard'
import { Label, Screen, T } from '~/ui'
import { SkyCta } from '~/ui/Widget'

/** Every guide for organisers (app/guides/page.tsx). */
export default function Guides() {
  return (
    <Screen>
      <View style={{ gap: 16, paddingTop: 16, paddingBottom: 12 }}>
        <Label size={11} tone="lime">Guides for organisers</Label>
        <T accessibilityRole="header" weight="heading" tone="text" size={40} style={{ letterSpacing: -1.4, lineHeight: 42 }}>Run a better weekly game.</T>
        <T size={17} style={{ color: '#a9bfd9', lineHeight: 28 }}>Short, practical guides for whoever books the pitch, picks the teams and chases the money.</T>
      </View>
      {GUIDES.map((guide) => <GuideCard key={guide.slug} guide={guide} />)}
      <SkyCta title="Your next game is this week." body="Free while in beta. Add your players tonight and pick the teams tomorrow." button="Start your league" onPress={() => router.push('/new')} />
    </Screen>
  )
}
