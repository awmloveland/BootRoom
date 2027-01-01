// The league's name, season and details above each tab (components/LeaguePageHeader.tsx).
import { formatKickoffTime } from '@/lib/dates'
import { pendingRequestsBannerText } from '@/lib/review'
import { getSeasonProgress, isLeagueDetailsFilled } from '@/lib/utils'
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, Button, color, H, Icon, type IconName, Label, radius, Row, T } from '~/ui'
import { JoinSheet } from '~/ui/JoinCard'
import type { LeagueView } from '~/ui/LeagueScreen'
import { leagueUrl, send } from '~/ui/share'

export function LeagueHeader(view: LeagueView) {
  const { league, weeks, players, isAdmin, isAuthenticated, joinStatus, pendingRequests, share, dayIndex } = view
  const [joining, setJoining] = useState(false)
  const { season, played, total, pct } = getSeasonProgress(weeks, dayIndex)
  const filled = isLeagueDetailsFilled({ location: league.location, day: league.day, kickoff_time: league.kickoff_time, bio: league.bio, player_count: players.length })
  const pending = pendingRequests.joinNames.length + pendingRequests.claimNames.length
  const banner = isAdmin ? pendingRequestsBannerText(pendingRequests) : null
  const member = joinStatus === 'member' || joinStatus === 'approved'
  const settings = () => router.navigate(`/${league.slug}/settings?tab=${pending ? 'members' : 'details'}`)

  return (
    <View style={{ gap: 14, marginBottom: 4 }}>
      <Row style={{ alignItems: 'flex-start' }} gap={14}>
        <View style={{ flex: 1, gap: 8 }}>
          <Row>
            <View style={{ width: 18, height: 2, backgroundColor: color.lime }} />
            <Label tone="lime" track={0.2}>{`Season ${season}`}</Label>
          </Row>
          <H size={26}>{league.name}</H>
          <Label weight="monoRegular" size={10} track={0.12}>{`${played} of ${total} weeks · ${pct}% complete`}</Label>
        </View>
        <Row style={{ paddingTop: 20 }}>
          {member ? (
            <Button small kind="outline" title="Share" icon={<Icon name="link" size={13} tint={color.text3} />}
              onPress={() => send(`${league.name} on Craft Football\n${leagueUrl(league.slug, share.leagueToken)}`)} />
          ) : joinStatus === 'pending' ? (
            <Label tone="muted" track={0.1}>Request pending</Label>
          ) : (
            <Button small title="Join League" icon={<Icon name="user-plus" size={13} tint={color.skyInk} />}
              onPress={() => (isAuthenticated ? setJoining(true) : router.push({ pathname: '/sign-in', params: { mode: 'signup', league: league.name } }))} />
          )}
          {isAdmin && (
            <Pressable accessibilityRole="button" accessibilityLabel={pending ? `League settings, ${pending} pending` : 'League settings'} hitSlop={6} onPress={settings} style={s.gear}>
              <Icon name="sliders-horizontal" size={14} />
              {pending > 0 && <View style={s.count}><T weight="mono" size={9} tone="skyInk" maxFontSizeMultiplier={1}>{pending > 9 ? '9+' : pending}</T></View>}
            </Pressable>
          )}
        </Row>
      </Row>

      {filled ? (
        <LeagueInfo details={league} playerCount={players.length} />
      ) : isAdmin ? (
        <Pressable accessibilityRole="button" onPress={settings} style={s.empty}>
          <T size={12} tone="faint" style={{ flex: 1 }}>Add your league details: location, schedule and a short bio.</T>
          <Label size={9.5} track={0.14} tone="muted">Add details</Label>
        </Pressable>
      ) : null}

      {banner && (
        <Row gap={12} style={s.banner}>
          <View style={s.bannerIcon}><Icon name="user-plus" tint={color.skyLight} /></View>
          <View style={{ flex: 1, gap: 2 }}>
            <T weight="headingMedium" size={14}>{banner.title}</T>
            <T size={12} numberOfLines={1} style={{ color: alpha(color.skyLight, 70) }}>{banner.detail}</T>
          </View>
          <Button small title="Review" onPress={settings} />
        </Row>
      )}
      <JoinSheet view={view} visible={joining} onClose={() => setJoining(false)} />
    </View>
  )
}

/** Where and when a league plays, its size and its bio (components/LeagueInfoBar.tsx). */
export function LeagueInfo({ details, playerCount }: {
  details: { location: string | null; day: string | null; kickoff_time: string | null; bio: string | null }; playerCount: number
}) {
  const when = [details.day?.slice(0, 3), formatKickoffTime(details.kickoff_time)].filter(Boolean).join(' @ ')
  return (
    <View style={{ gap: 10 }}>
      <Row gap={6} style={{ flexWrap: 'wrap' }}>
        {details.location ? <Pill icon="map-pin">{details.location}</Pill> : null}
        {when ? <Pill icon="calendar">{when}</Pill> : null}
        <Pill icon="users">{`${playerCount} players`}</Pill>
      </Row>
      {details.bio ? <T size={12} tone="faint" style={{ lineHeight: 18.5 }}>{details.bio}</T> : null}
    </View>
  )
}

/** The heading of a page reached from More, with a way back. */
export function SubpageHeader({ title, league }: { title: string; league: LeagueView['league'] }) {
  return (
    <View style={{ gap: 8, marginBottom: 6 }}>
      <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.navigate(`/${league.slug}/more`)} style={{ flexDirection: 'row', alignItems: 'center', gap: 7, paddingBottom: 6 }}>
        <Icon name="arrow-left" size={13} stroke={2.2} />
        <Label size={9.5} track={0.16} tone="muted">Back</Label>
      </Pressable>
      <H size={26}>{title}</H>
      <Label weight="monoRegular" size={10} track={0.14}>{league.name}</Label>
    </View>
  )
}

/** Asks a member with no linked player whether they have played, until dismissed. */
export function ClaimBanner({ league, tier, claim }: LeagueView) {
  const key = `dismissed-claim-banner-${league.id}`
  const [visible, setVisible] = useState(false)
  const wanted = tier === 'member' && claim.status === 'none'

  useEffect(() => {
    if (wanted) AsyncStorage.getItem(key).then((v) => setVisible(v === null)).catch(() => {})
  }, [key, wanted])

  if (!wanted || !visible) return null
  const dismiss = () => {
    setVisible(false)
    AsyncStorage.setItem(key, '1').catch(() => {})
  }
  return (
    <View style={[s.banner, { gap: 10 }]}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 2 }}>
          <T weight="headingMedium" size={14}>Have you played in this league before?</T>
          <T size={12} style={{ color: alpha(color.skyLight, 70) }}>Link your account to your player profile to see your stats and match history.</T>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss" hitSlop={14} onPress={dismiss}><Icon name="x" tint={alpha(color.sky, 60)} /></Pressable>
      </Row>
      <Pressable accessibilityRole="button" hitSlop={12} onPress={() => router.push('/account')} style={{ alignSelf: 'flex-start' }}>
        <T weight="headingMedium" size={12} tone="skyLight">Claim my profile →</T>
      </Pressable>
    </View>
  )
}

/** Closes each league screen for people outside the league. */
export function StartLeagueBanner() {
  return (
    <View style={s.start}>
      <View style={{ gap: 10 }}>
        <T accessibilityRole="header" weight="heading" size={30} tone="skyInk" style={{ letterSpacing: -1.2, lineHeight: 31 }}>Run your own game?</T>
        <T size={14} style={{ color: '#0b2a3f', lineHeight: 21 }}>Fair teams, results and tables for your league. Free while in beta.</T>
      </View>
      <Pressable accessibilityRole="button" onPress={() => router.push('/new')} style={({ pressed }) => [s.startButton, pressed && { backgroundColor: color.surface3 }]}>
        <T weight="heading" size={15} tone="text">Start a league</T>
      </Pressable>
    </View>
  )
}

function Pill({ icon, children }: { icon: IconName; children: string }) {
  return (
    <View style={s.pill}>
      <Icon name={icon} size={11} />
      <Label weight="monoRegular" size={9.5} track={0.12} tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{children}</Label>
    </View>
  )
}

const s = StyleSheet.create({
  gear: { width: 32, height: 32, borderRadius: radius.control, borderWidth: 1, borderColor: color.borderStrong, alignItems: 'center', justifyContent: 'center' },
  count: { position: 'absolute', top: -7, right: -7, minWidth: 18, height: 18, borderRadius: 9, borderWidth: 2, borderColor: color.bg, backgroundColor: color.red, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 2 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 24, maxWidth: '100%', paddingHorizontal: 9, borderRadius: radius.control, borderWidth: 1, borderColor: color.border, backgroundColor: color.surface2 },
  empty: { flexDirection: 'row', alignItems: 'center', gap: 16, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card, paddingHorizontal: 16, paddingVertical: 12 },
  banner: { borderWidth: 1, borderColor: alpha(color.sky, 50), backgroundColor: alpha(color.sky, 8), borderRadius: 8, paddingHorizontal: 16, paddingVertical: 12 },
  bannerIcon: { width: 32, height: 32, borderRadius: 16, backgroundColor: alpha(color.sky, 15), alignItems: 'center', justifyContent: 'center' },
  start: { marginTop: 12, gap: 20, borderRadius: radius.card, backgroundColor: color.sky, paddingHorizontal: 20, paddingVertical: 28 },
  startButton: { height: 48, borderRadius: radius.control, backgroundColor: color.skyInk, alignItems: 'center', justifyContent: 'center' },
})
