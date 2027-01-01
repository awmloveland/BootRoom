// The league exists: share it with the players (components/new-league/LiveScreen.tsx and LiveShareCard.tsx).
import type { AppLeague } from '@/lib/appTypes'
import { dayNameToIndex, formatLongFixtureDate, getPlayedWeeks, nextOccurrenceAfterToday } from '@/lib/dates'
import { getNextWeekNumber, seasonOfDate } from '@/lib/utils'
import * as Clipboard from 'expo-clipboard'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { SITE_URL } from '~/lib/env'
import { useApi } from '~/lib/useApi'
import { alpha, Button, color, Icon, Label, Pending, Row, T } from '~/ui'
import { leagueUrl, send } from '~/ui/share'
import { SetupStep } from '~/ui/SetupStep'

const initials = (name: string) => name.trim().split(/\s+/).map((part) => part[0]).slice(0, 2).join('').toUpperCase()

export default function NewLive() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  const [copied, setCopied] = useState(false)
  if (!league.data) return <Pending error={league.error} onRetry={league.refresh} />

  const { league: { name, day }, players, weeks, claim, share } = league.data
  const waiting = players.map((p) => p.name).filter((n) => n !== claim.playerName).sort((a, b) => a.localeCompare(b))
  const dayIndex = dayNameToIndex(day)
  const next = dayIndex === null ? null : nextOccurrenceAfterToday(dayIndex)
  const played = getPlayedWeeks(weeks).length
  const matchDay = day ?? 'match day'
  const url = `${SITE_URL}/${slug}`

  async function copy() {
    await Clipboard.setStringAsync(url)
    setCopied(true)
    setTimeout(() => setCopied(false), 1600)
  }

  return (
    <SetupStep
      eyebrow={<View style={s.live}><View style={s.dot} /><Label tone="lime">League created</Label></View>}
      title={
        <T accessibilityRole="header" weight="heading" tone="text" size={26} center style={{ letterSpacing: -0.8, lineHeight: 31 }}>
          {`${name}\n`}<T weight="heading" tone="lime" size={26}>is live.</T>
        </T>
      }
      sub={next
        ? `${played > 0 ? `${played} ${played === 1 ? 'game' : 'games'} imported. ` : ''}Week ${getNextWeekNumber(weeks, seasonOfDate(next))} is in the diary for ${formatLongFixtureDate(next)}.`
        : 'Set a match day in Settings to put week 1 in the diary.'}
      action={{ title: `Go to ${name}`, outline: true, onPress: () => router.replace(`/${slug}/overview`) }}
    >
      <View style={s.card}>
        <Label track={0.2} tone="skyLight">One thing left</Label>
        <T accessibilityRole="header" weight="heading" tone="text" size={20} style={{ letterSpacing: -0.4, marginTop: 8 }}>Get your players in</T>
        <T tone="muted" style={{ lineHeight: 21, marginTop: 8 }}>
          {waiting.length === 0
            ? `Just you so far. One link to the group chat and your players pick their names, see the table and get picked for ${matchDay}.`
            : `${waiting.length} ${waiting.length === 1 ? 'player' : 'players'} on your roster, none of them in yet. One link to the group chat and they pick their name, see the table and get picked for ${matchDay}.`}
        </T>
        {waiting.length > 0 && (
          <View style={s.players}>
            {waiting.map((n) => (
              <View key={n} accessible accessibilityLabel={n} style={s.player}>
                <View style={s.avatar}><T weight="mono" size={9} tone="text" maxFontSizeMultiplier={1.2}>{initials(n)}</T></View>
                <T size={12} tone="text3">{n.split(' ')[0]}</T>
              </View>
            ))}
          </View>
        )}
        <Button title="Share with the group" icon={<Icon name="share-2" size={16} tint={color.skyInk} />} style={{ minHeight: 52, borderRadius: 8, marginTop: 20 }}
          onPress={() => send(`${name} is on Craft Football: ${leagueUrl(slug, share.leagueToken)}`)} />
        <Row style={{ marginTop: 12 }}>
          <View style={s.url}><T weight="monoRegular" size={12} tone="muted" numberOfLines={1}>{url.replace('https://', '')}</T></View>
          <Button kind="outline" title={copied ? 'Copied' : 'Copy link'} style={{ minHeight: 44, minWidth: 96, borderRadius: 8 }} onPress={copy} />
        </Row>
        <T size={12.5} tone="faint" style={{ lineHeight: 19, marginTop: 12 }}>
          Anyone with the link can ask to join and pick their name. You approve them in one tap, and their stats follow them. You can share it any time from Settings.
        </T>
      </View>
    </SetupStep>
  )
}

const s = StyleSheet.create({
  live: { flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: alpha(color.lime, 40), borderRadius: 20, backgroundColor: alpha(color.lime, 10), paddingHorizontal: 12, paddingVertical: 5 },
  dot: { width: 6, height: 6, borderRadius: 3, backgroundColor: color.lime },
  card: { borderWidth: 1, borderColor: alpha(color.sky, 45), borderRadius: 14, backgroundColor: color.surface, padding: 20, boxShadow: '0 18px 44px rgba(0,0,0,.42), 0 0 0 6px rgba(56,189,248,.06)' },
  players: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 16 },
  player: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderActive, borderRadius: 15, paddingLeft: 4, paddingRight: 12 },
  avatar: { width: 22, height: 22, borderRadius: 11, backgroundColor: color.border, alignItems: 'center', justifyContent: 'center' },
  url: { flex: 1, minHeight: 44, justifyContent: 'center', borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 12 },
})
