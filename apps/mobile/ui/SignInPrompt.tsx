// Shown in place of the pages that are for members (components/HonoursLoginPrompt.tsx).
import { router } from 'expo-router'
import { View } from 'react-native'
import { Button, color, H, Icon, T } from '~/ui'

const COPY = {
  Seasons: 'Quarterly champions and every table, for players in this league.',
  Records: 'All-time records, streaks and titles, for players in this league.',
}

export function SignInPrompt({ tab, signedIn }: { tab: keyof typeof COPY; signedIn: boolean }) {
  return (
    <View style={{ alignItems: 'center', gap: 16, paddingVertical: 48 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="lock" size={22} tint={color.muted} />
      </View>
      <View style={{ gap: 5, maxWidth: 300 }}>
        <H size={20} style={{ textAlign: 'center' }}>{signedIn ? `${tab} is for members` : `Log in to see ${tab}`}</H>
        <T size={15} tone="muted" center style={{ lineHeight: 21 }}>{signedIn ? 'Ask to join from Overview.' : COPY[tab]}</T>
      </View>
      {!signedIn && <Button title="Log in" onPress={() => router.push('/sign-in')} style={{ minWidth: 160 }} />}
    </View>
  )
}
