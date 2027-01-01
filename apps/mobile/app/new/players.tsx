// Who plays, how they play and how strong they are
// (components/new-league/PlayersStep.tsx, MentalityStep.tsx and StrengthStep.tsx).
// The list stays on the phone until the last step saves it.
import type { AppLeague } from '@/lib/appTypes'
import { MAX_PLAYER_NAME, splitPastedNames } from '@/lib/playerUtils'
import type { Mentality, Strength } from '@/lib/types'
import { useLocalSearchParams, router } from 'expo-router'
import { useMemo, useRef, useState } from 'react'
import { Pressable, StyleSheet, TextInput, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { NO_SQUAD, SQUAD_KEY, type Squad, useDraft } from '~/lib/useDraft'
import { alpha, Button, color, Field, font, Icon, Label, Pending, T } from '~/ui'
import { MentalityControl, StrengthPills } from '~/ui/controls'
import { SetupRow, SetupStep } from '~/ui/SetupStep'

const MIN_PLAYERS = 2
const TWO_SIDES = 10

interface Entry {
  id: string; name: string; mentality: Mentality; strength: Strength
  /** Already in the league: listed, but not renamed or removed here. */
  saved?: boolean
}

let added = 0
const entry = (name: string): Entry => ({ id: `new-${Date.now()}-${added++}`, name, mentality: 'balanced', strength: 'average' })
const keyOf = (name: string) => name.trim().toLowerCase()
const named = (e: Entry) => e.name.trim() !== ''

/** The list to start from: the league's own players, then any squad from the free team picker. */
function seed({ players, claim }: AppLeague, squad: Squad): Entry[] {
  const saved = players
    .map((p): Entry => ({ id: p.name, name: p.name, mentality: p.mentality, strength: p.strength ?? 'average', saved: true }))
    .sort((a, b) => Number(b.name === claim.playerName) - Number(a.name === claim.playerName) || a.name.localeCompare(b.name))
  const blank = { ...entry(''), id: 'blank' }
  if (saved.length >= MIN_PLAYERS) return [...saved, blank]
  const names = splitPastedNames(squad.text)
  const markOf = (name: string) => squad.marks[names.find((n) => keyOf(n) === keyOf(name)) ?? '']
  return [
    // The organiser is often on their own list: keep their row, with what they marked.
    ...saved.map((e) => ({ ...e, ...markOf(e.name) })),
    ...names.filter((n) => !saved.some((e) => keyOf(e.name) === keyOf(n))).map((n) => ({ ...entry(n), id: `squad-${n}`, ...markOf(n) })),
    blank,
  ]
}

export default function NewPlayers() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  const [squad, , clearSquad] = useDraft(SQUAD_KEY, NO_SQUAD)
  const [stored, setEntries, clear] = useDraft<Entry[] | null>(`draft:roster:${slug}`, null)
  const [step, setStep] = useState<'players' | 'mentality' | 'strength'>('players')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const start = useMemo(() => (league.data ? seed(league.data, squad) : []), [league.data, squad])

  if (!league.data) return <Pending error={league.error} onRetry={league.refresh} />
  const { league: { id }, claim } = league.data
  const entries = stored ?? start
  const players = entries.filter(named)
  const patch = (entryId: string, change: Partial<Entry>) => setEntries(entries.map((e) => (e.id === entryId ? { ...e, ...change } : e)))

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${id}/roster`, 'PUT', { players: players.map(({ name, strength, mentality }) => ({ name: name.trim(), strength, mentality })) })
      await Promise.all([clear(), clearSquad()])
      router.replace(`/new/results?slug=${slug}`)
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }

  if (step === 'mentality') {
    return (
      <SetupStep key="mentality" n={5} title="How does each of them play?" onBack={() => setStep('players')}
        sub="GK is a dedicated keeper, in goal every game. Defensive, balanced and attacking help spread the shape across both sides."
        action={{ title: 'Continue', onPress: () => setStep('strength') }}>
        <View style={{ gap: 8 }}>
          {players.map((p) => (
            <SetupRow key={p.id} name={p.name} you={p.name === claim.playerName}>
              <View style={{ width: 184 }}><MentalityControl label={`Mentality of ${p.name}`} height={38} value={p.mentality} onChange={(mentality) => patch(p.id, { mentality })} /></View>
            </SetupRow>
          ))}
        </View>
      </SetupStep>
    )
  }

  if (step === 'strength') {
    return (
      <SetupStep key="strength" n={6} title="Who is above or below average?" onBack={busy ? undefined : () => setStep('mentality')} error={error}
        sub="A gut call to seed the first lineups. It fades out as each player's results come in. Members can see it, so keep it fair."
        action={{ title: 'Continue', busy, onPress: save }}>
        <View style={{ gap: 8 }}>
          {players.map((p) => (
            <SetupRow key={p.id} name={p.name} you={p.name === claim.playerName}>
              <View style={{ width: 184 }}><StrengthPills short label={`Strength of ${p.name}`} height={38} disabled={busy} value={p.strength} onChange={(strength) => patch(p.id, { strength })} /></View>
            </SetupRow>
          ))}
        </View>
      </SetupStep>
    )
  }

  return <WhoPlays entries={entries} you={claim.playerName} onChange={setEntries} onRename={(entryId, name) => patch(entryId, { name })} onNext={() => setStep('mentality')} onSkip={() => router.replace(`/${slug}/overview`)} />
}

function WhoPlays({ entries, you, onChange, onRename, onNext, onSkip }: {
  entries: Entry[]; you: string | null
  onChange: (entries: Entry[]) => void; onRename: (id: string, name: string) => void; onNext: () => void; onSkip: () => void
}) {
  const inputs = useRef<Record<string, React.ComponentRef<typeof TextInput> | null>>({})
  const [paste, setPaste] = useState<string | null>(null)
  const players = entries.filter(named)
  const keys = players.map((p) => keyOf(p.name))
  const dupe = players.find((_, i) => keys.indexOf(keys[i]) !== i)
  // Lists copied from a chat are often numbered.
  const pasted = splitPastedNames(paste ?? '').map((n) => n.replace(/^\d+[.):-]?\s*/, '').trim().slice(0, MAX_PLAYER_NAME)).filter((n) => n && !keys.includes(keyOf(n)))
  const count = players.length
  const enough = count >= TWO_SIDES

  return (
    <SetupStep key="players" n={4} title="Who plays?" sub="Add the regulars by name. They do not need an account yet."
      error={dupe && `${dupe.name.trim()} is already on the list`}
      action={{ title: 'Continue', disabled: count < MIN_PLAYERS || !!dupe, onPress: onNext }}
      secondary={{ title: paste === null ? 'Paste a list instead' : 'Add one at a time instead', onPress: () => setPaste(paste === null ? '' : null) }}>
      <View style={{ gap: 8 }}>
        {entries.map((e, i) => {
          if (e.saved) return <SetupRow key={e.id} name={e.name} you={e.name === you} />
          const last = i === entries.length - 1
          return (
            <SetupRow key={e.id} dashed={!named(e)} name={
              <TextInput
                ref={(input) => { inputs.current[e.id] = input }}
                accessibilityLabel={named(e) ? `Player name ${e.name}` : 'Add a player'}
                placeholder="Add a player" placeholderTextColor={color.ghost} keyboardAppearance="dark" selectionColor={color.sky}
                maxLength={MAX_PLAYER_NAME} autoCorrect={false} autoCapitalize="words" returnKeyType="next" submitBehavior="submit"
                value={e.name}
                onChangeText={(name) => {
                  // The row being typed into always has an empty one beneath it.
                  if (last && name) onChange([...entries.slice(0, -1), { ...e, name }, entry('')])
                  else onRename(e.id, name)
                }}
                onSubmitEditing={() => inputs.current[entries[i + 1]?.id]?.focus()}
                onBlur={() => { if (!last && !named(e)) onChange(entries.filter((other) => other.id !== e.id)) }}
                style={s.input}
              />
            }>
              {named(e) && (
                <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${e.name}`} hitSlop={4} onPress={() => onChange(entries.filter((other) => other.id !== e.id))} style={s.remove}>
                  <Icon name="x" size={16} tint={color.ghost} />
                </Pressable>
              )}
            </SetupRow>
          )
        })}
        {paste !== null && (
          <View style={s.paste}>
            <Field accessibilityLabel="Paste player names" placeholder="One name per line, or separated by commas" value={paste} onChangeText={setPaste} multiline autoFocus autoCorrect={false} style={{ minHeight: 120, borderWidth: 0, backgroundColor: 'transparent' }} />
            <Button title={`Add ${pasted.length} ${pasted.length === 1 ? 'player' : 'players'}`} disabled={pasted.length === 0}
              onPress={() => { onChange([...players, ...pasted.map(entry), entry('')]); setPaste(null) }} />
          </View>
        )}
      </View>
      <Label size={9.5} track={0.14} tone={enough ? 'lime' : 'ghost'} style={{ textAlign: 'center', marginTop: 12 }}>
        {`${count} ${count === 1 ? 'player' : 'players'} · ${enough ? 'enough for two sides' : `${TWO_SIDES} fills two sides of five`}`}
      </Label>
      <Pressable accessibilityRole="button" hitSlop={8} onPress={onSkip} style={{ alignSelf: 'center', marginTop: 12 }}><T size={12} tone="faint">Do this later</T></Pressable>
    </SetupStep>
  )
}

const s = StyleSheet.create({
  input: { flex: 1, minHeight: 38, paddingHorizontal: 10, paddingVertical: 6, color: color.text, fontFamily: font.medium, fontSize: 16 },
  remove: { width: 38, height: 38, alignItems: 'center', justifyContent: 'center' },
  paste: { borderWidth: 1, borderColor: alpha(color.sky, 45), borderRadius: 8, padding: 8, gap: 8 },
})
