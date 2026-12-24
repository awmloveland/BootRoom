import { router } from 'expo-router'
import { Pressable, View } from 'react-native'
import { color, Icon, type IconName, radius, T } from '~/ui'
import { LeagueScreen } from '~/ui/LeagueScreen'
import { leagueUrl, send } from '~/ui/share'

export default function More() {
  return (
    <LeagueScreen>
      {({ league, isAdmin, isAuthenticated, share }) => {
        const go = (page: 'records' | 'admin' | 'settings') => () => router.navigate(`/${league.slug}/${page}`)
        const items: { icon: IconName; title: string; detail: string; onPress: () => void }[] = [
          { icon: 'award', title: 'Records', detail: 'All-time records, streaks and titles', onPress: go('records') },
          ...(isAdmin ? [
            { icon: 'shield' as const, title: 'Admin', detail: 'Pitch fees and payments', onPress: go('admin') },
            { icon: 'sliders-horizontal' as const, title: 'League settings', detail: 'Members, details and requests', onPress: go('settings') },
          ] : []),
          { icon: 'link', title: 'Share league', detail: 'Send the league page to someone', onPress: () => send(`${league.name} on Craft Football\n${leagueUrl(league.slug, share.leagueToken)}`) },
          { icon: 'user', title: isAuthenticated ? 'Account settings' : 'Log in', detail: isAuthenticated ? 'Your name, sign-in and linked players' : 'See your stats and full league access', onPress: () => router.push(isAuthenticated ? '/account' : '/sign-in') },
          { icon: 'flag', title: 'Report this league', detail: 'Tell us about a problem', onPress: () => router.push({ pathname: '/contact', params: { report: league.slug } }) },
        ]
        return (
          <View style={{ borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' }}>
            {items.map((item, i) => (
              <Pressable
                key={item.title}
                accessibilityRole="button"
                onPress={item.onPress}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 16, paddingVertical: 13,
                  borderTopWidth: i ? 1 : 0, borderColor: color.borderSoft, backgroundColor: pressed ? color.surface2 : undefined,
                })}
              >
                <Icon name={item.icon} size={18} tint={color.sky} />
                <View style={{ flex: 1, gap: 2 }}>
                  <T weight="heading" size={14} tone="text">{item.title}</T>
                  <T size={12} tone="faint">{item.detail}</T>
                </View>
                <Icon name="chevron-right" tint={color.faint} />
              </Pressable>
            ))}
          </View>
        )
      }}
    </LeagueScreen>
  )
}
