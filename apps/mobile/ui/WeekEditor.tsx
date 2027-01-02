// Put a past week right. A card of what was recorded, each row opening a page
// of its own, which saves as soon as it is done.
import { DAY_SHORT, formatMonthYear, formatWeekDate, leagueNow, parseWeekDate } from '@/lib/dates'
import type { Player, Week } from '@/lib/types'
import { useState } from 'react'
import { ActivityIndicator, Alert, Pressable, StyleSheet, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { longDate } from '~/lib/when'
import { alpha, Button, color, Field, H, Icon, Label, ListRow, Notice, Panel, radius, Row, T, type Tone } from '~/ui'
import { ByHowMany, ExactMargin, marginOf, type Outcome, outcomeTitle, outcomeTone, WhoWon } from '~/ui/Outcome'
import { RoundButton } from '~/ui/Page'
import { FullScreen } from '~/ui/Sheet'
import { StepPage } from '~/ui/StepPage'
import { NameTag, TeamLines, TeamTitle } from '~/ui/TeamList'

type Status = 'played' | 'cancelled' | 'unrecorded' | 'dnf'
interface Recorded { date: string; status: Status; winner: Week['winner']; margin: number | null; notes: string; teamA: string[]; teamB: string[] }
type At = { page: 'match' | 'who' | 'lineups' | 'date' | 'note' } | { page: 'by' | 'exact'; side: 'teamA' | 'teamB' }

const wasPlayed = (w: Recorded) => w.status === 'played' || w.status === 'dnf'

function resultOf(w: Recorded): { title: string; tone: Tone } {
  if (w.status === 'cancelled') return { title: 'Cancelled', tone: 'redLight' }
  const outcome: Outcome | null = w.status === 'dnf' ? 'dnf' : w.winner
  if (w.status === 'unrecorded' || !outcome) return { title: 'No result yet', tone: 'muted' }
  return { title: `${outcomeTitle(outcome)}${w.margin && outcome !== 'draw' ? ` by ${w.margin}` : ''}`, tone: outcomeTone(outcome) }
}

export function WeekEditor({ leagueId, week, players, me, onClose }: {
  leagueId: string; week: Week; players: Player[]; me: string | null
  /** `changed` when anything was saved. */
  onClose: (changed: boolean) => void
}) {
  const [now, setNow] = useState<Recorded>({
    date: week.date, status: week.status === 'scheduled' ? 'unrecorded' : week.status, winner: week.winner,
    margin: week.goal_difference ?? null, notes: week.notes ?? '', teamA: week.teamA, teamB: week.teamB,
  })
  const [at, setAt] = useState<At>({ page: 'match' })
  const [exact, setExact] = useState('')
  const [changed, setChanged] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  function go(next: At) {
    setError(null)
    setAt(next)
  }

  async function save(patch: Partial<Recorded>) {
    if (busy) return
    const next = { ...now, ...patch }
    if (!wasPlayed(next)) Object.assign(next, { teamA: [], teamB: [] })
    if (next.status !== 'played') Object.assign(next, { winner: null, margin: null })
    setBusy(true)
    setError(null)
    try {
      // The route takes the whole week each time.
      await api(`/api/league/${leagueId}/weeks/${week.id}/edit`, 'PATCH', {
        date: next.date, status: next.status, winner: next.winner, notes: next.notes.trim() || null,
        goalDifference: next.margin, teamA: next.teamA, teamB: next.teamB,
      })
      setNow(next)
      setChanged(true)
      setAt({ page: 'match' })
    } catch (err) {
      setError(saveFailed(err))
    }
    setBusy(false)
  }

  function back() {
    if (busy) return
    if (at.page === 'match') return onClose(changed)
    go(at.page === 'by' ? { page: 'who' } : at.page === 'exact' ? { page: 'by', side: at.side } : { page: 'match' })
  }

  const kind = `Week ${week.week} · ${longDate(now.date)}`
  const common = { kind, back, error }

  const ask = (title: string, text: string | undefined, yes: string, patch: Partial<Recorded>, style: 'default' | 'destructive' = 'destructive') => Alert.alert(title, text, [
    { text: 'Keep', style: 'cancel' },
    { text: yes, style, onPress: () => save(patch) },
  ])
  /** Asks before one tap replaces a result that is already there. */
  function change(patch: Partial<Recorded>) {
    if (!wasPlayed(now)) return save(patch)
    ask('Change the result?', `From “${resultOf(now).title}” to “${resultOf({ ...now, ...patch }).title}”.`, 'Change', patch, 'default')
  }

  const pick = (outcome: Outcome) => {
    if (outcome === 'teamA' || outcome === 'teamB') go({ page: 'by', side: outcome })
    else change(outcome === 'dnf' ? { status: 'dnf', winner: null } : { status: 'played', winner: 'draw', margin: 0 })
  }
  const byPatch = (margin: number): Partial<Recorded> => ('side' in at ? { status: 'played', winner: at.side, margin } : {})

  function page() {
    switch (at.page) {
      case 'who': return <StepPage key="who" title="Who won?" {...common}><WhoWon teamA={now.teamA} teamB={now.teamB} me={me} disabled={busy} onPick={pick} /></StepPage>
      case 'by': return (
        <StepPage key="by" title="By how many?" {...common}>
          <ByHowMany outcome={at.side} disabled={busy} onPick={(margin) => change(byPatch(margin))} onMore={() => { setExact(''); go({ page: 'exact', side: at.side }) }} />
        </StepPage>
      )
      case 'exact': return (
        <StepPage key="exact" title="By how many?" {...common} button={{ title: 'Save result', busy, disabled: !exact, onPress: () => save(byPatch(marginOf(exact))) }}>
          <ExactMargin outcome={at.side} value={exact} onChange={setExact} />
        </StepPage>
      )
      case 'lineups': return <Lineups key="lineups" {...common} now={now} players={players} me={me} busy={busy} onSave={save} />
      case 'date': return <DatePage key="date" {...common} date={now.date} busy={busy} onSave={(date) => save({ date })} />
      case 'note': return <NotePage key="note" {...common} notes={now.notes} busy={busy} onSave={(notes) => save({ notes })} />
    }
    const result = resultOf(now)
    const played = wasPlayed(now)
    const row = (title: string, spoken: string, body: React.ReactNode, next: At, line = true) => (
      <ListRow line={line} minHeight={74} label={`${title}: ${spoken}. Change`} title={<T size={14} tone="muted">{title}</T>} sub={body} onPress={busy ? undefined : () => go(next)} chevron />
    )
    const text = (value: string, tone: Tone = 'text') => <T weight="medium" size={16} tone={tone}>{value}</T>
    return (
      <StepPage key="match" title="Edit match" {...common}>
        <Panel>
          {row('Result', result.title, text(result.title, result.tone), { page: 'who' }, false)}
          {played && row('Line-ups', `Team A, ${now.teamA.join(', ') || 'nobody'}. Team B, ${now.teamB.join(', ') || 'nobody'}`, now.teamA.length + now.teamB.length ? <View style={{ marginVertical: -4 }}><TeamLines bare teamA={now.teamA} teamB={now.teamB} me={me} /></View> : text('Nobody added yet', 'muted'), { page: 'lineups' })}
          {row('Date', longDate(now.date), text(`${longDate(now.date)} ${now.date.slice(-4)}`), { page: 'date' })}
          {row('Note', now.notes.trim() || 'none', now.notes.trim() ? text(now.notes.trim()) : text('Add a note', 'muted'), { page: 'note' })}
        </Panel>
        <View style={{ gap: 10 }}>
          {now.status !== 'cancelled' && (
            <Button kind="outline" title="Mark as cancelled" disabled={busy}
              onPress={() => ask(`Mark Week ${week.week} as cancelled?`, played ? 'Its result and line-ups are removed.' : 'It shows as cancelled in your results.', 'Mark as cancelled', { status: 'cancelled' })} />
          )}
          {now.status !== 'unrecorded' && (
            <Button kind="danger" title={now.status === 'cancelled' ? 'Undo the cancellation' : 'Clear the result'} disabled={busy}
              onPress={() => (now.status === 'cancelled' ? save({ status: 'unrecorded' }) : ask('Clear the result?', 'The line-ups are removed with it, so you would add both again.', 'Clear the result', { status: 'unrecorded' }))} />
          )}
          {busy && <ActivityIndicator color={color.sky} accessibilityLabel="Saving" />}
        </View>
      </StepPage>
    )
  }

  return <FullScreen onClose={back}>{page()}</FullScreen>
}

interface Common { kind: string; back: () => void; error: string | null; busy: boolean }
type Place = 'A' | 'B' | null
const PLACES: { place: Place; title: string }[] = [{ place: 'A', title: 'Team A' }, { place: 'B', title: 'Team B' }, { place: null, title: 'Didn’t play' }]

/** Tap a name, then where they belong. */
function Lineups({ now, players, me, busy, onSave, ...common }: Common & { now: Recorded; players: Player[]; me: string | null; onSave: (patch: Partial<Recorded>) => void }) {
  const [teamA, setTeamA] = useState(now.teamA)
  const [teamB, setTeamB] = useState(now.teamB)
  const [picked, setPicked] = useState<string | null>(null)
  const everyone = [...new Set([...players.map((p) => p.name), ...now.teamA, ...now.teamB])]
  const out = everyone.filter((n) => !teamA.includes(n) && !teamB.includes(n)).sort((a, b) => a.localeCompare(b))
  const placeOf = (name: string): Place => (teamA.includes(name) ? 'A' : teamB.includes(name) ? 'B' : null)
  const edited = [teamA, teamB].some((team, i) => { const was = i ? now.teamB : now.teamA; return team.length !== was.length || team.some((n) => !was.includes(n)) })

  function move(place: Place) {
    const to = (list: string[], on: boolean) => [...list.filter((n) => n !== picked), ...(on ? [picked!] : [])]
    setTeamA(to(teamA, place === 'A'))
    setTeamB(to(teamB, place === 'B'))
    setPicked(null)
  }

  return (
    <View style={{ flex: 1 }}>
      <StepPage title="Line-ups" {...common} button={edited && !picked ? { title: 'Save line-ups', busy, onPress: () => onSave({ teamA, teamB }) } : undefined}>
        <View style={{ gap: 22, paddingBottom: picked ? 150 : 0 }}>
          {PLACES.map(({ place, title }) => {
            const names = place === 'A' ? teamA : place === 'B' ? teamB : out
            return (
              <View key={title} style={{ gap: 9 }}>
                {place ? <TeamTitle team={place} /> : <T weight="heading" size={13} tone="muted" style={{ letterSpacing: 0.52, textTransform: 'uppercase' }}>{title}</T>}
                <View style={s.names}>
                  {names.length === 0 && <T tone="muted">Nobody</T>}
                  {names.map((n) => (
                    <Pressable key={n} accessibilityRole="button" accessibilityLabel={`${n}, ${title}`} accessibilityState={{ selected: picked === n }} disabled={busy} onPress={() => setPicked(picked === n ? null : n)}>
                      <NameTag team={place} large picked={picked === n}>{n === me ? 'You' : n}</NameTag>
                    </Pressable>
                  ))}
                </View>
              </View>
            )
          })}
        </View>
      </StepPage>
      {picked && (
        <View style={s.move}>
          <Row style={{ justifyContent: 'space-between' }}>
            <T weight="medium" size={16} tone="text" style={{ flexShrink: 1 }}>{`Move ${picked === me ? 'yourself' : picked} to`}</T>
            <Pressable accessibilityRole="button" accessibilityLabel="Leave them where they are" hitSlop={14} onPress={() => setPicked(null)}><Icon name="x" size={18} tint={color.muted} stroke={2.2} /></Pressable>
          </Row>
          <Row gap={10}>
            {PLACES.filter((p) => p.place !== placeOf(picked)).map((p) => (
              <Pressable key={p.title} accessibilityRole="button" onPress={() => move(p.place)} style={({ pressed }) => [s.place, p.place === 'A' && s.placeA, p.place === 'B' && s.placeB, pressed && { opacity: 0.7 }]}>
                <T weight="heading" size={17} tone={p.place === 'A' ? 'skyLight' : p.place === 'B' ? 'violetLight' : 'text'}>{p.title}</T>
              </Pressable>
            ))}
          </Row>
        </View>
      )}
    </View>
  )
}

/** A month at a time. A past week cannot move into the future. */
function DatePage({ date, busy, onSave, ...common }: Common & { date: string; onSave: (date: string) => void }) {
  const [picked, setPicked] = useState(date)
  const [month, setMonth] = useState(() => { const d = parseWeekDate(date); return new Date(d.getFullYear(), d.getMonth(), 1) })
  const today = leagueNow()
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate()
  const blanks = (month.getDay() + 6) % 7
  const turn = (by: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + by, 1))
  const last = month.getFullYear() === today.getFullYear() && month.getMonth() === today.getMonth()
  return (
    <StepPage title="Date" {...common} button={{ title: 'Save date', busy, disabled: picked === date, onPress: () => onSave(picked) }}>
      <Panel>
        <Row style={s.month}>
          <RoundButton icon="chevron-left" label="Month before" onPress={() => turn(-1)} />
          <H size={18}>{formatMonthYear(formatWeekDate(month))}</H>
          <View style={{ width: 44 }}>{!last && <RoundButton icon="chevron-right" label="Month after" onPress={() => turn(1)} />}</View>
        </Row>
        <View style={s.days}>
          {[...DAY_SHORT.slice(1), DAY_SHORT[0]].map((d) => <View key={d} style={s.day}><Label size={10}>{d}</Label></View>)}
          {Array.from({ length: blanks }, (_, i) => <View key={`b${i}`} style={s.day} />)}
          {Array.from({ length: days }, (_, i) => {
            const day = new Date(month.getFullYear(), month.getMonth(), i + 1)
            const value = formatWeekDate(day)
            const on = value === picked
            const future = day > today
            return (
              <Pressable key={value} accessibilityRole="button" accessibilityLabel={longDate(value)} accessibilityState={{ selected: on, disabled: future }} disabled={future || busy} onPress={() => setPicked(value)} style={s.day}>
                <View style={[s.dayDot, on && { backgroundColor: color.sky }]}>
                  <T weight={on ? 'bold' : 'medium'} size={16} tone={on ? 'skyInk' : future ? 'ghost' : 'text'} maxFontSizeMultiplier={1.2}>{i + 1}</T>
                </View>
              </Pressable>
            )
          })}
        </View>
      </Panel>
      <Notice>{longDate(picked)}</Notice>
    </StepPage>
  )
}

function NotePage({ notes, busy, onSave, ...common }: Common & { notes: string; onSave: (notes: string) => void }) {
  const [text, setText] = useState(notes)
  return (
    <StepPage title="Note" {...common} button={{ title: 'Save note', busy, disabled: text.trim() === notes.trim(), onPress: () => onSave(text) }}>
      <Field accessibilityLabel="Note" placeholder="Anything worth remembering?" value={text} onChangeText={setText} maxLength={1000} multiline autoFocus />
    </StepPage>
  )
}

const s = StyleSheet.create({
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 7 },
  move: { position: 'absolute', left: 0, right: 0, bottom: 0, gap: 14, paddingHorizontal: 16, paddingTop: 16, paddingBottom: 38, borderTopWidth: 1, borderColor: color.borderActive, borderTopLeftRadius: 20, borderTopRightRadius: 20, backgroundColor: color.surface2 },
  place: { flex: 1, height: 52, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.tile, backgroundColor: color.surface },
  placeA: { borderColor: alpha(color.sky, 50), backgroundColor: color.teamA },
  placeB: { borderColor: alpha(color.violet, 50), backgroundColor: color.teamB },
  month: { justifyContent: 'space-between', paddingHorizontal: 12, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.borderSoft },
  days: { flexDirection: 'row', flexWrap: 'wrap', padding: 8 },
  day: { width: `${100 / 7}%`, height: 46, alignItems: 'center', justifyContent: 'center' },
  dayDot: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
})
