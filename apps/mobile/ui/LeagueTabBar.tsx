// The floating glass bar at the bottom of a league, and above it the next game for admins.
import { type Tabs, useSegments } from 'expo-router'
import type { ComponentProps } from 'react'
import { Platform, Pressable, StyleSheet, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { shortGameDay } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import { useLeague } from '~/providers/LeagueProvider'
import { color, H, Icon, type IconName, T } from '~/ui'
import { NextGameAction } from '~/ui/NextGameCard'
import { Fade, Frost } from '~/ui/Page'

type BarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0]

const HEIGHT = 62
const NEXT = 48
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
  // A match or a player's page is pushed on top of its list.
  const nested = (useSegments() as string[]).some((part) => part === '[week]' || part === '[player]')
  const showNext = !!view?.isAdmin && !NO_NEXT_GAME.includes(open.name) && !nested
  const fade = bottom + HEIGHT + (showNext ? NEXT + GAP : 0) + 24

  return (
    <View pointerEvents="box-none" style={s.holder}>
      <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: fade }}><Fade up height={fade} from={0.6} /></View>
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

/** See-through glass: what scrolls beneath shows, blurred, with light along the top edge. */
function Glass({ radius }: { radius: number }) {
  return (
    <View pointerEvents="none" style={[s.glass, { borderRadius: radius }]}>
      <Frost intensity={30} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.1} />
            <Stop offset="1" stopColor="#fff" stopOpacity={0.03} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sheen)" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.13)' }]} />
    </View>
  )
}

function NextGameBar() {
  const game = useNextGame()
  if (!game) return null
  return (
    <View style={s.next}>
      <Glass radius={NEXT / 2} />
      <H header={false} size={15} maxFontSizeMultiplier={1.2}>{`Week ${game.week}`}</H>
      <T tone={game.error ? 'redLight' : 'text'} numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flex: 1, opacity: game.error ? 1 : 0.7 }}>{game.error ?? shortGameDay(game.date, game.kickoff)}</T>
      <NextGameAction />
    </View>
  )
}

const s = StyleSheet.create({
  holder: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
  bar: { height: HEIGHT, flexDirection: 'row', padding: 4, borderRadius: HEIGHT / 2, boxShadow: '0 10px 30px rgba(0,0,0,.34)' },
  /** Android has no blur, so its bars are nearly solid. */
  glass: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: Platform.OS === 'android' ? 'rgba(22,33,52,.96)' : 'rgba(22,33,52,.2)' },
  tab: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: (HEIGHT - 8) / 2 },
  next: { height: NEXT, flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: GAP, paddingLeft: 17, paddingRight: 18, borderRadius: NEXT / 2, boxShadow: '0 10px 30px rgba(0,0,0,.34)' },
})
