// Shown on the tabs that are for members (components/HonoursLoginPrompt.tsx).
import { router } from 'expo-router'
import { View } from 'react-native'
import { Button, color, Icon, Row, T } from '~/ui'

const COPY = {
  Seasons: 'See quarterly champions and standings for your league.',
  Records: 'See all-time records, streaks and titles for your league.',
  'Line-up Lab': 'Try out teams for your league.',
}

export function SignInPrompt({ tab, signedIn }: { tab: keyof typeof COPY; signedIn: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 56 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="lock" size={22} tint={color.faint} />
      </View>
      <View style={{ gap: 4, maxWidth: 320 }}>
        <T accessibilityRole="header" weight="heading" size={16} tone="text" center>{signedIn ? `${tab} is for league members` : `Sign in to view ${tab}`}</T>
        <T tone="faint" center>{signedIn ? 'Ask to join this league from the top of the page.' : COPY[tab]}</T>
      </View>
      {!signedIn && (
        <Row gap={12}>
          <Button kind="outline" title="Log in" onPress={() => router.push('/sign-in')} />
          <Button title="Join league" onPress={() => router.push('/sign-in')} />
        </Row>
      )}
    </View>
  )
}
