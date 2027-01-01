import '~/lib/crypto'
// One weight per import: the package root would bundle every weight.
import { IBMPlexMono_400Regular } from '@expo-google-fonts/ibm-plex-mono/400Regular'
import { IBMPlexMono_700Bold } from '@expo-google-fonts/ibm-plex-mono/700Bold'
import { Inter_400Regular } from '@expo-google-fonts/inter/400Regular'
import { Inter_500Medium } from '@expo-google-fonts/inter/500Medium'
import { Inter_600SemiBold } from '@expo-google-fonts/inter/600SemiBold'
import { Inter_700Bold } from '@expo-google-fonts/inter/700Bold'
import { SpaceGrotesk_500Medium } from '@expo-google-fonts/space-grotesk/500Medium'
import { SpaceGrotesk_700Bold } from '@expo-google-fonts/space-grotesk/700Bold'
import { useFonts } from 'expo-font'
import { DarkTheme, Stack, ThemeProvider } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { AuthProvider } from '~/providers/AuthProvider'
import { NavProvider } from '~/providers/NavProvider'
import { color, font } from '~/ui'

SplashScreen.preventAutoHideAsync().catch(() => {})

const theme = { ...DarkTheme, colors: { ...DarkTheme.colors, background: color.bg, card: color.bg, border: color.border, primary: color.sky, text: color.text } }

export default function RootLayout() {
  const [loaded, error] = useFonts({
    IBMPlexMono_400Regular, IBMPlexMono_700Bold,
    Inter_400Regular, Inter_500Medium, Inter_600SemiBold, Inter_700Bold,
    SpaceGrotesk_500Medium, SpaceGrotesk_700Bold,
  })
  const ready = loaded || !!error

  useEffect(() => {
    if (ready) SplashScreen.hideAsync().catch(() => {})
  }, [ready])

  if (!ready) return null
  return (
    <SafeAreaProvider>
      <ThemeProvider value={theme}>
        <AuthProvider>
          <NavProvider>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerTitleStyle: { fontFamily: font.heading }, headerBackButtonDisplayMode: 'minimal' }}>
              <Stack.Screen name="index" options={{ title: 'Craft Football', headerShown: false }} />
              <Stack.Screen name="sign-in" options={{ title: 'Sign in', presentation: 'modal' }} />
              <Stack.Screen name="your-name" options={{ title: 'Your name' }} />
              <Stack.Screen name="account" options={{ title: 'Account' }} />
              <Stack.Screen name="[slug]" options={{ headerShown: false }} />
              <Stack.Screen name="invite" options={{ title: 'Invite' }} />
              <Stack.Screen name="team-picker" options={{ title: 'Team picker' }} />
              <Stack.Screen name="new/index" options={{ title: 'Create a league' }} />
              <Stack.Screen name="new/players" options={{ title: 'Create a league' }} />
              <Stack.Screen name="new/results" options={{ title: 'Create a league' }} />
              <Stack.Screen name="new/live" options={{ title: 'League created' }} />
              <Stack.Screen name="guides/index" options={{ title: 'Guides' }} />
              <Stack.Screen name="guides/[guide]" options={{ title: 'Guide' }} />
              <Stack.Screen name="contact" options={{ title: 'Contact us' }} />
              <Stack.Screen name="platform/index" options={{ title: 'Platform' }} />
              <Stack.Screen name="platform/[id]" options={{ title: 'League' }} />
              <Stack.Screen name="platform/usage" options={{ title: 'Usage' }} />
            </Stack>
          </NavProvider>
        </AuthProvider>
      </ThemeProvider>
    </SafeAreaProvider>
  )
}
