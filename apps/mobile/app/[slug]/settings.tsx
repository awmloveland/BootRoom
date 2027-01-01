// League settings: details, members and players, as on the website
// (components/LeagueSettings.tsx and LeagueDetailsForm.tsx).
import type { AppLeagueSettings } from '@/lib/appTypes'
import { LEAGUE_BIO_MAX, LEAGUE_LOCATION_MAX, LEAGUE_NAME_MAX } from '@/lib/leagueDetails'
import { buildReviewItems } from '@/lib/review'
import { dayNameToIndex, nextOccurrenceAfterToday } from '@/lib/utils'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { Button, color, Field, Icon, type IconName, Label, Pending, Row, T } from '~/ui'
import { Group } from '~/ui/controls'
import { DayTimeFields } from '~/ui/DayTimeFields'
import { Dialog } from '~/ui/Dialog'
import { LeagueInfo } from '~/ui/LeagueHeader'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { MemberSettings } from '~/ui/MemberSettings'
import { RosterSettings } from '~/ui/RosterSettings'
import { Badge, Widget } from '~/ui/Widget'

type Section = 'details' | 'members' | 'players'

const SECTIONS: { id: Section; label: string; icon: IconName }[] = [
  { id: 'details', label: 'League details', icon: 'info' },
  { id: 'members', label: 'Members', icon: 'users' },
  { id: 'players', label: 'Players', icon: 'user-cog' },
]

export default function Settings() {
  return <LeagueScreen title="Settings">{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Admins only.</T>)}</LeagueScreen>
}

function Body(view: LeagueView) {
  const { slug, tab } = useLocalSearchParams<{ slug: string; tab?: string }>()
  const settings = useApi<AppLeagueSettings>(`/api/app/league/${slug}/settings`)
  const section = SECTIONS.find((x) => x.id === tab)?.id ?? 'details'
  const pending = settings.data ? buildReviewItems(settings.data.requests, settings.data.claims).length : 0
  const reload = async () => { await Promise.all([settings.reload(), view.reload()]) }

  return (
    <>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={s.tabs}>
        {SECTIONS.map(({ id, label, icon }) => {
          const on = id === section
          return (
            <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: on }}
              accessibilityLabel={id === 'members' && pending ? `${label}, ${pending} pending` : label}
              onPress={() => router.setParams({ tab: id })} style={[s.tab, on && { borderColor: color.sky }]}>
              <Icon name={icon} size={13} tint={on ? color.text : color.muted} />
              <Label size={10.5} track={0.1} tone={on ? 'text' : 'muted'}>{label}</Label>
              {id === 'members' && pending > 0 && (
                <View style={s.count}><T weight="mono" size={9} tone="skyInk" maxFontSizeMultiplier={1}>{pending > 9 ? '9+' : pending}</T></View>
              )}
            </Pressable>
          )
        })}
      </ScrollView>

      {section === 'details' ? <Details {...view} />
        : !settings.data ? <Pending error={settings.error} onRetry={settings.refresh} />
        : section === 'members' ? <MemberSettings leagueId={view.league.id} leagueName={view.league.name} data={settings.data} reload={reload} />
        : <RosterSettings leagueId={view.league.id} roster={settings.data.roster} reload={reload} />}
    </>
  )
}

const shortDay = (date: Date) => date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' })

/** '07 Jan 2027' as a date. */
function weekDate(text: string): Date {
  const [day, month, year] = text.split(' ')
  return new Date(`${month} ${day} ${year}`)
}

function Details({ league, weeks, players, reload }: LeagueView) {
  const [name, setName] = useState(league.name)
  const [location, setLocation] = useState(league.location ?? '')
  const [day, setDay] = useState(league.day ?? '')
  const [time, setTime] = useState(league.kickoff_time ?? '')
  const [bio, setBio] = useState(league.bio ?? '')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [move, setMove] = useState<{ id: string; from: string; to: string; date: string } | null>(null)

  const edit = (set: (value: string) => void) => (value: string) => {
    set(value)
    setSaved(false)
    setError(null)
  }

  async function save(reschedule?: { id: string; date: string }) {
    setBusy(true)
    setError(null)
    try {
      const data = await api<{ slug?: string }>(`/api/league/${league.id}/details`, 'PATCH', {
        name: name.trim(), location: location.trim() || null, day: day || null, kickoff_time: time || null, bio: bio.trim() || null,
      })
      if (reschedule) await api(`/api/league/${league.id}/weeks/${reschedule.id}`, 'PATCH', { date: reschedule.date })
      if (data.slug && data.slug !== league.slug) return router.replace(`/${data.slug}/settings`)
      await reload()
      setSaved(true)
    } catch (err) {
      setError(errorText(err))
    }
    setMove(null)
    setBusy(false)
  }

  // A new match day can carry the game already scheduled with it.
  function submit() {
    if (!name.trim()) return setError('League name is required')
    const scheduled = weeks.find((w) => w.status === 'scheduled' && w.id)
    const index = dayNameToIndex(day)
    if (day === league.day || !scheduled?.id || index === null || index === undefined) return save()
    const date = nextOccurrenceAfterToday(index)
    setMove({ id: scheduled.id, from: shortDay(weekDate(scheduled.date)), to: shortDay(weekDate(date)), date })
  }

  return (
    <View style={{ gap: 16 }}>
      <LeagueInfo details={{ location, day, kickoff_time: time, bio }} playerCount={players.length} />

      <Widget bodyStyle={{ padding: 16, gap: 16 }} header={
        <View style={{ gap: 2, paddingVertical: 4 }}>
          <T accessibilityRole="header" weight="headingMedium" tone="text">League details</T>
          <T size={12} tone="muted">Visible to all members and the public.</T>
        </View>
      }>
        <View style={{ gap: 6 }}>
          <Field label="League name" value={name} onChangeText={edit(setName)} maxLength={LEAGUE_NAME_MAX} placeholder="e.g. Craft Football" />
          <T size={12} tone="faint">URL: <T size={12} tone="muted">{`craft-football.com/${league.slug}`}</T></T>
        </View>
        <Field label="Location" value={location} onChangeText={edit(setLocation)} maxLength={LEAGUE_LOCATION_MAX} placeholder="e.g. Hackney Marshes" />
        <DayTimeFields day={day} onDay={edit(setDay)} time={time} onTime={edit(setTime)} />
        <Group label="Players in league" hint="Counted automatically from the Players tab.">
          <Row><T tone="muted">{`${players.length} players`}</T><Badge size={8}>Auto</Badge></Row>
        </Group>
        <View style={{ gap: 6 }}>
          <Field label="Bio" value={bio} onChangeText={edit(setBio)} maxLength={LEAGUE_BIO_MAX} multiline placeholder="A short description of your league..." />
          <T size={12} tone="ghost">Keep it short: one or two sentences works best.</T>
        </View>
        {error ? <T accessibilityLiveRegion="polite" size={13} tone="red">{error}</T> : null}
        <Button title={saved ? 'Saved' : 'Save details'} kind={saved ? 'outline' : 'primary'} busy={busy} disabled={saved} onPress={submit} />
      </Widget>

      {move && (
        <Dialog band={false} title="Move the next match?" busy={busy} onClose={() => setMove(null)} footer={
          <Button kind="quiet" title="Cancel" disabled={busy} onPress={() => setMove(null)} />
        }>
          <T size={13} tone="muted" style={{ lineHeight: 20 }}>
            {"You've changed the match day"}{league.day ? <> from <T size={13} weight="medium" tone="text">{league.day}</T></> : null} to <T size={13} weight="medium" tone="text">{day}</T>.
          </T>
          <Choice title="Move this match" detail={`Reschedule ${move.from} → ${move.to}`} disabled={busy} onPress={() => save({ id: move.id, date: move.date })} />
          <Choice title="Keep this match" detail={`Leave ${move.from} as it is, apply ${day} from the next game`} disabled={busy} onPress={() => save()} />
        </Dialog>
      )}
    </View>
  )
}

function Choice({ title, detail, disabled, onPress }: { title: string; detail: string; disabled: boolean; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={({ pressed }) => [s.choice, (pressed || disabled) && { opacity: 0.6 }]}>
      <T weight="medium" tone="text">{title}</T>
      <T size={12} tone="muted">{detail}</T>
    </Pressable>
  )
}

const s = StyleSheet.create({
  tabs: { flexGrow: 0, marginBottom: 8, borderBottomWidth: 1, borderColor: color.borderSoft },
  tab: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, borderBottomWidth: 2, borderColor: 'transparent' },
  count: { minWidth: 16, height: 16, borderRadius: 8, paddingHorizontal: 4, alignItems: 'center', justifyContent: 'center', backgroundColor: color.red },
  choice: { gap: 2, borderWidth: 1, borderColor: color.borderStrong, borderRadius: 6, backgroundColor: color.border, paddingHorizontal: 16, paddingVertical: 10 },
})
