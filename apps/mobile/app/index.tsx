// Mirrors components/LeagueList.tsx, and the top of components/landing/Hero.tsx when signed out.
import type { AppHome, HomeLeague, HomePendingLeague } from '@/lib/appTypes'
import { DAY_SHORT, daysAwayLabel, parseWeekDate } from '@/lib/dates'
import { ordinalSuffix } from '@/lib/standings'
import { Redirect, router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useRef } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { SITE_URL } from '~/lib/env'
import { useApi } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { alpha, Button, cardShadow, color, H, Icon, Label, Pending, radius, Row, Screen, T } from '~/ui'
import { AppHeader } from '~/ui/AppHeader'
import { FORM_TINT, FormDots } from '~/ui/FormDots'
import { Glow } from '~/ui/Glow'
import { FaceOff } from '~/ui/TeamList'
import { Badge } from '~/ui/Widget'

export default function Home() {
  const { loading, userId } = useAuth()
  if (loading) return <Pending error={null} onRetry={() => {}} />
  return (
    <View style={{ flex: 1 }}>
      <AppHeader />
      {userId ? <Leagues /> : <Welcome />}
    </View>
  )
}

function Welcome() {
  return (
    <Screen>
      <View style={{ gap: 14, paddingTop: 20, paddingBottom: 16 }}>
        <Label tone="lime">Free while in beta · 5, 6 & 7-a-side</Label>
        <T accessibilityRole="header" weight="heading" size={40} tone="text" maxFontSizeMultiplier={1.2} style={{ letterSpacing: -1.4, lineHeight: 41 }}>Results, stats and fair teams.</T>
        <T weight="heading" size={24} tone="sky" maxFontSizeMultiplier={1.3} style={{ letterSpacing: -0.72 }}>For your weekly game.</T>
        <T size={15} tone="muted" style={{ lineHeight: 23 }}>
          You run the game. Craft Football picks even sides, keeps every result, builds the tables and remembers who still owes you for the pitch.
        </T>
        <Button title="Start your league" onPress={() => router.push('/new')} style={{ minHeight: 52, marginTop: 8 }} />
        <Button kind="outline" title="Log in or create account" onPress={() => router.push('/sign-in')} style={{ minHeight: 52 }} />
      </View>

      {/* Examples, as on the website. The two floating cards overlap the match card. */}
      <View accessible accessibilityLabel="Example: a champion, a match result and pitch fees">
        <View style={[s.float, { width: '88%', marginBottom: -30, zIndex: 1, borderColor: alpha(color.lime, 40), backgroundColor: '#14241f' }]}>
          <Row style={{ justifyContent: 'space-between' }}>
            <View style={{ gap: 5 }}>
              <Label tone="lime">Q4 2025 champion</Label>
              <T weight="heading" size={22} tone="text" style={{ letterSpacing: -0.66 }}>Marcus Reid</T>
              <T size={13} style={{ color: '#a9bfd9' }}>25 pts · 8 wins · 1 draw</T>
            </View>
            <View style={s.trophy}><Icon name="trophy" size={21} tint={color.lime} stroke={1.8} /></View>
          </Row>
        </View>
        <View style={s.card}>
          <Row style={s.exampleHead}>
            <Label>Week 14 · 25 Mar · 5-a-side</Label>
            <Label tone="lime">Full time</Label>
          </Row>
          <View style={{ alignItems: 'center', gap: 8, paddingTop: 20, paddingBottom: 18 }}>
            <T weight="mono" size={44} tone="sky" style={{ letterSpacing: -1.8, lineHeight: 48 }}>+2</T>
            <Label>Team A won by 2 goals</Label>
          </View>
          <View style={{ paddingHorizontal: 20, paddingBottom: 74 }}>
            <FaceOff teamA={['Marcus Reid', 'Callum Shaw', 'Rav Singh']} teamB={['Jordan Taylor', 'Dylan Carter', 'Nathan Wright']}
              ratingA={40.912} ratingB={40.888} winner={null} goalkeepers={[]} me={null} />
          </View>
        </View>
        <View style={[s.float, { width: '92%', marginTop: -52, alignSelf: 'flex-end', borderColor: color.borderActive, backgroundColor: color.surface3 }]}>
          <Row style={{ alignItems: 'flex-end', justifyContent: 'space-between' }}>
            <View style={{ flexShrink: 1, gap: 6 }}>
              <Label>Pitch fees · last 30 days</Label>
              <T weight="heading" size={26} tone="text" style={{ letterSpacing: -0.78 }}>£42 to collect</T>
            </View>
            <T weight="mono" size={12} tone="lime">£198 in</T>
          </Row>
          <View style={s.track}><View style={{ height: 6, width: '82.5%', backgroundColor: color.lime }} /></View>
        </View>
      </View>
      <MoreLinks />
    </Screen>
  )
}

function Leagues() {
  const { data, error, refreshing, refresh } = useApi<AppHome>('/api/app/home')
  // With exactly one league, open it, but only once: going back must stay here.
  const opened = useRef(false)
  const only = data?.leagues.length === 1 && data.pending.length === 0 ? data.leagues[0] : null
  if (only && !opened.current) {
    opened.current = true
    return <Redirect href={`/${only.slug}/overview`} />
  }
  const none = data && data.leagues.length === 0 && data.pending.length === 0

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <View style={{ paddingTop: 16, paddingBottom: 8 }}><H size={26}>Your leagues</H></View>
      {!data ? <Pending error={error} onRetry={refresh} /> : none ? <NoLeagues /> : (
        <>
          {data.leagues.map((league) => <LeagueCard key={league.id} league={league} />)}
          {data.pending.map((league) => <PendingCard key={league.id} league={league} />)}
          <Pressable accessibilityRole="button" onPress={() => router.push('/new')} style={({ pressed }) => [s.create, pressed && { borderColor: color.sky }]}>
            <View style={[s.tile, { height: 54, backgroundColor: alpha(color.sky, 12) }]}><Icon name="plus" size={20} tint={color.skyLight} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <T weight="heading" size={15} tone="text" style={{ letterSpacing: -0.3 }}>Create a league</T>
              <T size={12} tone="muted">Set one up for your own game in a few minutes.</T>
            </View>
          </Pressable>
        </>
      )}
      {data && <MoreLinks />}
    </Screen>
  )
}

function NoLeagues() {
  return (
    <>
      <T size={13} tone="muted">{"You're not in a league yet."}</T>
      <View style={[s.card, { borderColor: color.borderActive }]}>
        <Glow spots={[{ tint: color.sky, opacity: 0.16, x: '12%', y: '0%', r: '45%' }, { tint: color.lime, opacity: 0.1, x: '90%', y: '100%', r: '40%' }]} />
        <View style={{ padding: 20, gap: 10, alignItems: 'flex-start' }}>
          <Label tone="lime" track={0.2}>Run your own game</Label>
          <T weight="heading" size={20} tone="text" style={{ letterSpacing: -0.5 }}>Create a league for your weekly game</T>
          <T size={13} tone="muted" style={{ lineHeight: 20 }}>Add your players and record each result. The table, form and stats build themselves.</T>
          <Button title="Create a league" icon={<Icon name="plus" tint={color.skyInk} />} onPress={() => router.push('/new')} style={{ marginTop: 6 }} />
        </View>
      </View>
      <T size={12} tone="faint" style={{ lineHeight: 19 }}>{"Joining someone else's league? Open the link they sent you and ask to join from there."}</T>
    </>
  )
}

/** The parts of the site that need no league, as in the website's footer. */
function MoreLinks() {
  const links: [string, () => void][] = [
    ['Free team picker', () => router.push('/team-picker')],
    ['Guides', () => router.push('/guides')],
    ['Contact', () => router.push('/contact')],
    ['Privacy', () => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)],
  ]
  return (
    <Row gap={20} style={s.links}>
      {links.map(([title, onPress]) => (
        <Pressable key={title} accessibilityRole="link" hitSlop={{ top: 14, bottom: 14, left: 8, right: 8 }} onPress={onPress}>
          <T weight="bodyMedium" size={13} tone="muted">{title}</T>
        </Pressable>
      ))}
    </Row>
  )
}

function DateTile({ date }: { date: string | null }) {
  if (!date) return <View style={[s.tile, s.tileEmpty]}><Label track={0.16} tone="ghost">TBC</Label></View>
  const [day, month] = date.split(' ')
  return (
    <View style={[s.tile, { borderWidth: 1, borderColor: color.borderActive, backgroundColor: color.surface2 }]}>
      <Label track={0.16} tone="sky" maxFontSizeMultiplier={1.1}>{DAY_SHORT[parseWeekDate(date).getDay()]}</Label>
      <T weight="heading" size={22} tone="text" maxFontSizeMultiplier={1.1} style={{ letterSpacing: -0.66 }}>{parseInt(day, 10)}</T>
      <Label size={8.5} track={0.16} maxFontSizeMultiplier={1.1}>{month}</Label>
    </View>
  )
}

function LeagueCard({ league }: { league: HomeLeague }) {
  const { nextDate, you } = league
  const away = nextDate ? daysAwayLabel(nextDate) : null
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/${league.slug}/overview`)} style={({ pressed }) => [s.card, pressed && { borderColor: color.sky }]}>
      <Row gap={14} style={{ padding: 12, alignItems: 'stretch' }}>
        <DateTile date={nextDate} />
        <View style={{ flex: 1, gap: 4, paddingVertical: 2 }}>
          <T weight="heading" size={16} tone="text" numberOfLines={1} style={{ letterSpacing: -0.32 }}>{league.name}</T>
          {(league.meta || !nextDate) && <T size={12} tone="muted" numberOfLines={1}>{league.meta ?? 'No match scheduled yet'}</T>}
          <Row gap={6} style={{ flexWrap: 'wrap', marginTop: 6 }}>
            {away && <Badge size={8.5} kind="sky">{away}</Badge>}
            {league.team && <Badge size={8.5} kind={league.team === 'A' ? 'sky' : 'violet'}>{`You're on Team ${league.team}`}</Badge>}
            {league.lineupsSet && !league.team && <Badge size={8.5} kind="lime">Line-ups set</Badge>}
            {nextDate && !league.lineupsSet && <Badge size={8.5}>Line-ups not picked</Badge>}
            {league.pendingCount > 0 && <Badge size={8.5} kind="sky">{`${league.pendingCount} ${league.pendingCount === 1 ? 'request' : 'requests'} to review`}</Badge>}
          </Row>
        </View>
        <View style={{ justifyContent: 'center' }}><Icon name="chevron-right" tint={color.faint} /></View>
      </Row>
      {you ? (
        <Row gap={0} style={s.cells}>
          <Cell label={`${you.quarterLabel} table`}>
            <T weight="mono" size={12} tone={you.position ? 'text' : 'ghost'}>{you.position ? `${you.position}${ordinalSuffix(you.position)}` : '·'}</T>
          </Cell>
          <Cell label="Your form" line><FormDots form={you.form} size={12} /></Cell>
          <Cell label="Last game" line>
            <T weight="mono" size={12} style={{ color: you.lastGame ? FORM_TINT[you.lastGame.result] : color.ghost }}>{you.lastGame?.label ?? '·'}</T>
          </Cell>
        </Row>
      ) : !league.hasResults && (
        <View style={[s.cells, { paddingHorizontal: 12, paddingVertical: 10 }]}>
          <T size={12} tone="muted">{league.isAdmin ? 'No results yet. Record your first game to start the table.' : 'No results yet.'}</T>
        </View>
      )}
    </Pressable>
  )
}

function Cell({ label, line, children }: { label: string; line?: boolean; children: React.ReactNode }) {
  return (
    <View style={[{ flex: 1, gap: 6, paddingHorizontal: 12, paddingVertical: 10 }, line && { borderLeftWidth: 1, borderColor: color.borderSoft }]}>
      <Label size={8} track={0.12} numberOfLines={1}>{label}</Label>
      {children}
    </View>
  )
}

function PendingCard({ league }: { league: HomePendingLeague }) {
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/${league.slug}/overview`)} style={({ pressed }) => [s.card, pressed && { borderColor: color.sky }]}>
      <Row gap={14} style={{ padding: 12, alignItems: 'stretch' }}>
        <View style={[s.tile, s.tileEmpty]}><Icon name="clock" size={20} tint={color.faint} /></View>
        <View style={{ flex: 1, gap: 4, paddingVertical: 2 }}>
          <T weight="heading" size={16} tone="text" numberOfLines={1} style={{ letterSpacing: -0.32 }}>{league.name}</T>
          <T size={12} tone="muted">Waiting for an admin to let you in.</T>
          <Badge size={8.5} kind="warning" style={{ marginTop: 6, alignSelf: 'flex-start' }}>Request pending</Badge>
        </View>
        <View style={{ justifyContent: 'center' }}><Icon name="chevron-right" tint={color.faint} /></View>
      </Row>
    </Pressable>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  tile: { width: 54, borderRadius: 8, paddingVertical: 8, alignItems: 'center', justifyContent: 'center' },
  tileEmpty: { borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong },
  cells: { alignItems: 'stretch', borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: alpha(color.surface2, 60) },
  create: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 12, marginTop: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.card },
  links: { flexWrap: 'wrap', justifyContent: 'center', rowGap: 28, marginTop: 24, paddingVertical: 20, borderTopWidth: 1, borderColor: color.borderSoft },
  float: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 18, paddingVertical: 15, boxShadow: '0 22px 50px rgba(0,0,0,.6)' },
  trophy: { width: 46, height: 46, borderRadius: 23, borderWidth: 1, borderColor: alpha(color.lime, 40), backgroundColor: alpha(color.lime, 12), alignItems: 'center', justifyContent: 'center' },
  exampleHead: { justifyContent: 'space-between', flexWrap: 'wrap', borderBottomWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 20, paddingTop: 44, paddingBottom: 13 },
  track: { height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: color.border, marginTop: 14 },
})
