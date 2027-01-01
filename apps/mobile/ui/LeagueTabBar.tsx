// The floating glass bar at the bottom of a league, and above it the next game for admins.
import { type Tabs, useSegments } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { gameDay } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import { useLeague } from '~/providers/LeagueProvider'
import { Button, color, H, Icon, type IconName, Label, T } from '~/ui'
import { Fade, Frost } from '~/ui/Page'

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

const HEIGHT = 62
const NEXT = 60
const GAP = 8

const TABS: { route: string; title: string; icon: IconName; admin?: boolean; also?: string }[] = [
  { route: 'overview', title: 'Overview', icon: 'layout-grid' },
  { route: 'results', title: 'Results', icon: 'clipboard-list' },
  { route: 'players', title: 'Players', icon: 'users' },
  { route: 'honours', title: 'Seasons', icon: 'calendar', also: 'records' },
  { route: 'admin', title: 'Fees', icon: 'wallet', admin: true },
]
/** Overview has the full card instead, Fees is about money, and a match page is about that match. */
const NO_NEXT_GAME = ['overview', 'admin']

const useBarBottom = () => Math.max(useSafeAreaInsets().bottom - 4, 12)

/** How much of a page's end the bars cover. */
export function useBottomRoom(nextGame: boolean): number {
  return useBarBottom() + HEIGHT + (nextGame ? NEXT + GAP : 0) + 20
}

export function LeagueTabBar({ state, emitter, navigateToTab }: BarProps) {
  const { view } = useLeague()
  const { fontScale } = useWindowDimensions()
  const bottom = useBarBottom()
  const open = state.routes[state.index]
  // Inside Results, a match page is pushed on top of the list.
  const nested = (useSegments() as string[]).includes('[week]')
  const showNext = !!view?.isAdmin && !NO_NEXT_GAME.includes(open.name) && !nested
  const fade = bottom + HEIGHT + (showNext ? NEXT + GAP : 0) + 24

  return (
    <View pointerEvents="box-none" style={s.holder}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fade }}><Fade up height={fade} hold={0.3} from={0.96} /></View>
      {showNext && <NextGameBar />}
      <View accessibilityRole="tablist" style={[s.bar, { marginBottom: bottom }]}>
        <Glass radius={HEIGHT / 2} />
        {TABS.filter((t) => !t.admin || view?.isAdmin).map((tab) => {
          const route = state.routes.find((r) => r.name === tab.route)
          if (!route) return null
          const on = open.name === tab.route || open.name === tab.also
          return (
            <Pressable
              key={tab.route}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={tab.title}
              onPress={() => {
                // The open tab goes back to its top; another opens where it was left.
                const event = emitter.emit({ type: 'tabPress', target: on ? open.key : route.key, canPreventDefault: true })
                if (!on && !event.defaultPrevented) navigateToTab(route.key)
              }}
              style={[s.tab, on && { backgroundColor: 'rgba(120,120,128,.24)' }]}
            >
              <Icon name={tab.icon} size={22} tint={on ? color.sky : color.text3} stroke={2} />
              <T weight={on ? 'medium' : 'bodyMedium'} size={fontScale > 1.3 ? 9 : 11} tone={on ? 'sky' : 'text3'} numberOfLines={1} maxFontSizeMultiplier={1.15}>{tab.title}</T>
            </Pressable>
          )
        })}
      </View>
    </View>
  )
}

function Glass({ radius }: { radius: number }) {
  return <View pointerEvents="none" style={[s.glass, { borderRadius: radius }]}><Frost intensity={38} /><View style={[StyleSheet.absoluteFill, { backgroundColor: color.surface2, opacity: Platform.OS === 'android' ? 0.98 : 0.72 }]} /></View>
}

const STATE = { none: 'No teams', set: 'Teams set', played: 'Result needed', cancelled: 'Cancelled' }

function NextGameBar() {
  const game = useNextGame()
  if (!game) return null
  const action = game.state === 'none' ? { title: 'Pick teams', onPress: game.pickTeams }
    : game.state === 'set' ? { title: 'Edit teams', onPress: game.pickTeams }
    : game.state === 'played' ? { title: 'Enter result', onPress: () => game.enterResult() }
    : game.reactivate && { title: 'Put it back on', onPress: game.reactivate }
  return (
    <View style={s.next}>
      <Glass radius={NEXT / 2} />
      <View style={{ flex: 1, gap: 3 }}>
        <H header={false} size={15} numberOfLines={1} maxFontSizeMultiplier={1.2}>{gameDay(game.date, game.kickoff)}</H>
        <Label size={10} tone={game.error ? 'redLight' : 'muted'} numberOfLines={1} maxFontSizeMultiplier={1.2}>{game.error ?? `Week ${game.week} · ${STATE[game.state]}`}</Label>
      </View>
      {action && <Button small kind={game.state === 'set' || game.state === 'cancelled' ? 'outline' : 'primary'} title={action.title} busy={game.busy} onPress={action.onPress} style={{ borderRadius: 22, paddingHorizontal: 16 }} />}
    </View>
  )
}

const s = StyleSheet.create({
  holder: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: { height: HEIGHT, flexDirection: 'row', padding: 4, borderRadius: HEIGHT / 2, boxShadow: '0 12px 30px rgba(0,0,0,.45)' },
  glass: { ...StyleSheet.absoluteFill, overflow: 'hidden', borderWidth: 1, borderColor: color.borderActive },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: (HEIGHT - 8) / 2 },
  next: { height: NEXT, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: GAP, paddingLeft: 19, paddingRight: 8, borderRadius: NEXT / 2 },
})
