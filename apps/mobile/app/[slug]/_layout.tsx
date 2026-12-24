import Svg, { Path } from 'react-native-svg'
import { router, Tabs, useLocalSearchParams } from 'expo-router'
import { LeagueProvider, useLeague } from '~/providers/LeagueProvider'
import { Button, color, font } from '~/ui'

const ICONS: Record<string, string> = {
  overview: 'M3 11l9-8 9 8M5 10v10h14V10',
  results: 'M4 6h16M4 12h16M4 18h10',
  players: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0',
  honours: 'M8 4h8v5a4 4 0 01-8 0zM6 5H3v2a3 3 0 003 3M18 5h3v2a3 3 0 01-3 3M12 13v4M8 20h8',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
}

const icon = (name: string) => ({ color: tint }: { color: unknown }) => (
  <Svg width={22} height={22} viewBox="0 0 24 24" fill="none">
    <Path d={ICONS[name]} stroke={tint as string} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" />
  </Svg>
)

function LeagueTabs() {
  const { data } = useLeague()
  const home = () => <Button small kind="quiet" title="Leagues" onPress={() => router.dismissTo('/')} />
  return (
    <Tabs
      screenOptions={{
        headerTitle: data?.league.name ?? '',
        headerTitleStyle: { fontFamily: font.heading },
        headerLeft: home,
        headerShadowVisible: false,
        tabBarActiveTintColor: color.sky,
        tabBarInactiveTintColor: color.faint,
        tabBarStyle: { borderTopColor: color.border },
      }}
    >
      <Tabs.Screen name="overview" options={{ title: 'Overview', tabBarIcon: icon('overview') }} />
      <Tabs.Screen name="results" options={{ title: 'Results', tabBarIcon: icon('results') }} />
      <Tabs.Screen name="players" options={{ title: 'Players', tabBarIcon: icon('players') }} />
      <Tabs.Screen name="honours" options={{ title: 'Seasons', tabBarIcon: icon('honours') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('more') }} />
      <Tabs.Screen name="records" options={{ href: null }} />
      <Tabs.Screen name="lineup-lab" options={{ href: null }} />
      <Tabs.Screen name="admin" options={{ href: null }} />
      <Tabs.Screen name="settings" options={{ href: null }} />
      <Tabs.Screen name="index" options={{ href: null }} />
    </Tabs>
  )
}

export default function LeagueLayout() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  return (
    <LeagueProvider slug={slug}>
      <LeagueTabs />
    </LeagueProvider>
  )
}
