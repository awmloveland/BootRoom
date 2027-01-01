import { Tabs, useLocalSearchParams } from 'expo-router'
import { LeagueProvider } from '~/providers/LeagueProvider'
import { color, font, Icon, type IconName } from '~/ui'

const icon = (name: IconName) => ({ color: tint }: { color: unknown }) => <Icon name={name} size={20} tint={tint as string} />

export default function LeagueLayout() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  return (
    <LeagueProvider slug={slug}>
      <Tabs
        screenOptions={{
          // Each screen draws the website's bar itself (ui/AppHeader.tsx).
          headerShown: false,
          tabBarActiveTintColor: color.sky,
          tabBarInactiveTintColor: color.faint,
          tabBarAllowFontScaling: false,
          tabBarLabelStyle: { fontFamily: font.mono, fontSize: 8.5, letterSpacing: 0.7, textTransform: 'uppercase' },
          tabBarStyle: { backgroundColor: color.bg, borderTopColor: color.border },
        }}
      >
        <Tabs.Screen name="overview" options={{ title: 'Overview', tabBarIcon: icon('layout-grid') }} />
        <Tabs.Screen name="results" options={{ title: 'Results', tabBarIcon: icon('clipboard-list') }} />
        <Tabs.Screen name="players" options={{ title: 'Players', tabBarIcon: icon('users') }} />
        <Tabs.Screen name="honours" options={{ title: 'Seasons', tabBarIcon: icon('calendar') }} />
        <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: icon('ellipsis') }} />
        <Tabs.Screen name="records" options={{ href: null }} />
        <Tabs.Screen name="lineup-lab" options={{ href: null }} />
        <Tabs.Screen name="admin" options={{ href: null }} />
        <Tabs.Screen name="settings" options={{ href: null }} />
        <Tabs.Screen name="index" options={{ href: null }} />
      </Tabs>
    </LeagueProvider>
  )
}
