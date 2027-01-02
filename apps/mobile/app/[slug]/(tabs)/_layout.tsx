import { Tabs } from 'expo-router'
import { LeagueTabBar } from '~/ui/LeagueTabBar'

// The bar draws its own tabs (ui/LeagueTabBar.tsx). Records is opened from Seasons, and Fees is for admins.
export default function TabsLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <LeagueTabBar {...props} />}>
      <Tabs.Screen name="overview" />
      <Tabs.Screen name="results" />
      <Tabs.Screen name="players" />
      <Tabs.Screen name="honours" />
      <Tabs.Screen name="records" />
      <Tabs.Screen name="admin" />
    </Tabs>
  )
}
