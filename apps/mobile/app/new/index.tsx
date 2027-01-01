// Start a league: its name, place and time, one question at a time
// (components/new-league/NameStep.tsx, WhereStep.tsx and WhenStep.tsx). The
// last one creates it, then players and past results follow on their own screens.
import { parseKickoffInput } from '@/lib/dates'
import { LEAGUE_BIO_MAX, LEAGUE_LOCATION_MAX, LEAGUE_NAME_MAX } from '@/lib/leagueDetails'
import { generateSlug, slugCode } from '@/lib/utils'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useAuth } from '~/providers/AuthProvider'
import { alpha, color, Field, font, Icon, Label, T } from '~/ui'
import { bigField, SetupStep } from '~/ui/SetupStep'

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function NewLeague() {
  const { userId } = useAuth()
  const [step, setStep] = useState<'name' | 'where' | 'when'>('name')
  const [name, setName] = useState('')
  const [bio, setBio] = useState<string | null>(null)
  const [location, setLocation] = useState('')
  const [day, setDay] = useState('Thursday')
  const [time, setTime] = useState('20:00')
  // Sent with every attempt, so a retry after a lost reply does not make a second league.
  const [code] = useState(slugCode)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const slug = generateSlug(name)

  if (!userId) {
    return (
      <SetupStep n={1} title="First, who are you?" sub="You will be the admin of this league. Use the name your teammates know you by; it becomes your player."
        action={{ title: 'Create account', onPress: () => router.push({ pathname: '/sign-in', params: { mode: 'signup' } }) }}
        secondary={{ title: 'I already have an account', onPress: () => router.push('/sign-in') }} />
    )
  }

  async function create() {
    setBusy(true)
    setError(null)
    try {
      const league = await api<{ slug: string }>('/api/games', 'POST', {
        name: name.trim(), location: location.trim() || null, day, kickoff_time: time, bio: bio?.trim() || null, code,
      })
      router.replace(`/new/players?slug=${league.slug}`)
    } catch (err) {
      setError(errorText(err) === 'slug_taken' ? 'That league address is taken. Try a different name.' : errorText(err))
      setBusy(false)
    }
  }

  if (step === 'name') {
    const next = () => { if (slug) setStep('where') }
    return (
      <SetupStep key="name" n={1} title="What is your league called?" sub="This becomes your link too. It is set now and stays put if you rename the league later."
        action={{ title: 'Continue', disabled: !slug, onPress: next }}
        secondary={bio === null && { title: 'Add a short bio', onPress: () => setBio('') }}>
        <Field accessibilityLabel="League name" placeholder="e.g. Hackney Thursdays" maxLength={LEAGUE_NAME_MAX} value={name} onChangeText={setName}
          returnKeyType="next" onSubmitEditing={next} autoFocus style={[bigField, { minHeight: 54, fontSize: 17, fontFamily: font.medium }]} />
        <T weight="monoRegular" size={11} tone="ghost" center style={{ marginTop: 12 }}>craft-football.com/<T weight="monoRegular" size={11}>{slug && `${slug}-${code}`}</T></T>
        {bio !== null && (
          <View style={{ marginTop: 20 }}>
            <Field accessibilityLabel="Short bio" placeholder="A line or two about the game. Optional." maxLength={LEAGUE_BIO_MAX} value={bio} onChangeText={setBio} multiline style={[bigField, { minHeight: 72 }]} />
          </View>
        )}
      </SetupStep>
    )
  }

  if (step === 'where') {
    const next = () => { if (location.trim()) setStep('when') }
    return (
      <SetupStep key="where" n={2} title="Where do you play?" sub="Name the pitch or venue. We save it so it reads well on your league page." onBack={() => setStep('name')}
        action={{ title: 'Continue', disabled: !location.trim(), onPress: next }}>
        <Field accessibilityLabel="Venue" placeholder="e.g. Mabley Green" maxLength={LEAGUE_LOCATION_MAX} value={location} onChangeText={setLocation}
          returnKeyType="next" onSubmitEditing={next} autoFocus style={bigField} />
      </SetupStep>
    )
  }

  return (
    <SetupStep key="when" n={3} title="When do you play?" sub={`Same slot every week. Your first match goes in the diary for the next ${day}.`}
      onBack={busy ? undefined : () => setStep('where')} error={error} action={{ title: 'Create league', busy, onPress: create }}>
      <T tone="muted" style={{ marginBottom: 8 }}>Match day</T>
      <View accessibilityRole="radiogroup" accessibilityLabel="Match day" style={{ flexDirection: 'row', gap: 6 }}>
        {DAYS.map((d) => (
          <Pressable key={d} accessibilityRole="radio" accessibilityLabel={d} accessibilityState={{ checked: d === day }} onPress={() => setDay(d)} style={[s.day, d === day && s.dayOn]}>
            <Label size={10} track={0.1} tone={d === day ? 'skyLight' : 'muted'} numberOfLines={1}>{d.slice(0, 3)}</Label>
          </Pressable>
        ))}
      </View>
      <T tone="muted" style={{ marginTop: 20, marginBottom: 8 }}>Kick-off</T>
      <Kickoff time={time} onChange={setTime} />
    </SetupStep>
  )
}

/** The kick-off time: a quarter of an hour either way, or typed. */
function Kickoff({ time, onChange }: { time: string; onChange: (time: string) => void }) {
  // What is being typed; null while it shows the saved time.
  const [typed, setTyped] = useState<string | null>(null)
  const [h, m] = time.split(':').map(Number)
  const suffix = h < 12 ? 'am' : 'pm'
  const display = `${h % 12 || 12}:${String(m).padStart(2, '0')}`
  const invalid = !!typed && parseKickoffInput(typed, suffix) === null

  function step(minutes: number) {
    const total = (h * 60 + m + minutes + 1440) % 1440
    setTyped(null)
    onChange(`${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`)
  }
  function commit() {
    const parsed = typed !== null && typed !== display ? parseKickoffInput(typed, suffix) : null
    if (parsed) onChange(parsed)
    setTyped(null)
  }

  return (
    <View style={[s.kickoff, invalid && { borderColor: alpha(color.red, 60) }]}>
      <Pressable accessibilityRole="button" accessibilityLabel="15 minutes earlier" onPress={() => step(-15)} style={s.step}><Icon name="minus" size={20} /></Pressable>
      <View style={s.time}>
        <TextInput accessibilityLabel="Kick-off time" value={typed ?? display} onFocus={() => setTyped(display)} onChangeText={setTyped} onBlur={commit} selectTextOnFocus
          keyboardType="numbers-and-punctuation" keyboardAppearance="dark" returnKeyType="done" maxFontSizeMultiplier={1.3} style={s.timeText} />
        <T weight="mono" size={13} tone="muted">{suffix}</T>
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="15 minutes later" onPress={() => step(15)} style={s.step}><Icon name="plus" size={20} /></Pressable>
    </View>
  )
}

const s = StyleSheet.create({
  day: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface },
  dayOn: { borderColor: color.sky, backgroundColor: 'rgba(8,47,73,.6)' },
  kickoff: { minHeight: 50, flexDirection: 'row', alignItems: 'stretch', borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, overflow: 'hidden' },
  step: { width: 56, alignItems: 'center', justifyContent: 'center' },
  time: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, borderLeftWidth: 1, borderRightWidth: 1, borderColor: color.border },
  timeText: { minWidth: 72, paddingVertical: 8, textAlign: 'right', color: color.text, fontFamily: font.mono, fontSize: 18 },
})
