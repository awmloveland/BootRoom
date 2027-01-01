import { Stack, useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { rememberLeague } from '~/lib/lastLeague'
import { GameProvider } from '~/providers/GameProvider'
import { LeagueProvider } from '~/providers/LeagueProvider'

// A link straight to the settings still has the league to go back to.
export const unstable_settings = { initialRouteName: '(tabs)' }

export default function LeagueLayout() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  useEffect(() => { rememberLeague(slug) }, [slug])
  return (
    <LeagueProvider slug={slug}>
      <GameProvider>
        <Stack screenOptions={{ headerShown: false }} />
      </GameProvider>
    </LeagueProvider>
  )
}
