// Past results, so the first line-ups start from real games (components/new-league/ResultsStep.tsx).
import { latestPlayedMatchDay, lineupConfidence, nextDraftDate, sidesFormat } from '@/components/new-league/confidence'
import type { AppLeague } from '@/lib/appTypes'
import { dayNameToIndex, getPlayedWeeks, parseWeekDate } from '@/lib/dates'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { useDraft } from '~/lib/useDraft'
import { alpha, color, Icon, Label, Pending, Row, T } from '~/ui'
import { type DraftGame, ImportGame } from '~/ui/ImportGame'
import { ResultChip } from '~/ui/MatchCard'
import { SetupStep } from '~/ui/SetupStep'

const FULL = 5
const byNewest = (a: DraftGame, b: DraftGame) => parseWeekDate(b.date).getTime() - parseWeekDate(a.date).getTime()

export default function NewResults() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  const [games, setGames, clear] = useDraft<DraftGame[]>(`draft:results:${slug}`, [])
  const [open, setOpen] = useState<{ draft: DraftGame; editing: boolean } | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!league.data) return <Pending error={league.error} onRetry={league.refresh} />
  const { league: { id, day, kickoff_time }, players, weeks } = league.data
  const roster = players.map((p) => p.name).sort((a, b) => a.localeCompare(b))
  const latest = latestPlayedMatchDay(dayNameToIndex(day), kickoff_time)
  const imported = getPlayedWeeks(weeks).map((w): DraftGame => ({ date: w.date, teamA: w.teamA, teamB: w.teamB, winner: w.winner, goalDifference: w.goal_difference ?? 0 }))
  // A draft on a date the league already holds is an import whose reply was lost: it landed.
  const drafts = games.filter((g) => !imported.some((i) => i.date === g.date))
  const all = [...imported, ...drafts].sort(byNewest)
  const { percent, line, tone } = lineupConfidence(all.length)
  const pending = drafts.length
  const done = () => router.replace(`/new/live?slug=${slug}`)

  // The import adds a player for any name it does not know, so hold back a game that lists someone since removed.
  const strangersIn = (g: DraftGame) => [...g.teamA, ...g.teamB].filter((n) => !roster.includes(n))
  const stale = drafts.find((g) => strangersIn(g).length > 0)
  const strangers = stale ? strangersIn(stale) : []

  async function importAll() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${id}/weeks/import`, 'POST', { games: drafts })
      await clear()
      done()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      league.reload()
    }
  }

  return (
    <SetupStep n={7} title="Any past results?"
      sub="Every game you add makes your first lineups fairer. After five games a player's rating stands on results, not your gut call. Five games is the sweet spot."
      error={stale ? `${strangers.join(', ')} ${strangers.length === 1 ? 'is' : 'are'} no longer on the roster. Open the game on ${parseInt(stale.date, 10)} ${stale.date.slice(3)} and fix the line-up.` : error}
      action={pending === 0 && imported.length > 0 ? { title: 'Finish', onPress: done } : {
        title: pending === 0 ? 'Import games and finish' : `Import ${pending} ${pending === 1 ? 'game' : 'games'} and finish`,
        busy, disabled: pending === 0 || !!stale, onPress: importAll,
      }}
      secondary={{ title: 'Skip for now', onPress: done }}>
      <View style={s.card}>
        <Row gap={16}>
          <View style={{ flex: 1, gap: 2 }}>
            <T weight="medium" tone="text">Lineup confidence</T>
            <T size={12.5} tone="muted" style={{ lineHeight: 18 }}>{line}</T>
          </View>
          <View style={[s.percent, { borderColor: alpha(color[tone], 40), backgroundColor: alpha(color[tone], 12) }]}><T weight="mono" size={20} tone={tone}>{`${percent}%`}</T></View>
        </Row>
        <View accessible={false} style={{ flexDirection: 'row', gap: 3, marginTop: 16 }}>
          {Array.from({ length: FULL }, (_, i) => <View key={i} style={[s.segment, { backgroundColor: i < all.length ? color[tone] : color.border }]} />)}
        </View>
        <View style={{ height: 16, marginTop: 6 }}>
          <Tick at={0} text="0" games={all.length} style={{ left: 0 }} />
          <Tick at={3} text="3 · useful" games={all.length} style={{ left: '35%', width: '50%', textAlign: 'center' }} />
          <Tick at={5} text="5 · full" games={all.length} style={{ right: 0 }} />
        </View>
      </View>

      {all.map((g, i) => {
        const saved = imported.includes(g)
        return (
          <Pressable key={g.date} accessibilityRole="button" disabled={saved || busy} onPress={() => setOpen({ draft: g, editing: true })} style={({ pressed }) => [s.game, pressed && { borderColor: color.borderActive }]}>
            <View style={{ flex: 1, gap: 2 }}>
              <T weight="heading" tone="text">{`Game ${all.length - i}`}</T>
              <Label weight="monoRegular" size={9.5} track={0.14}>{`${parseInt(g.date, 10)} ${g.date.slice(3)} · ${sidesFormat(g.teamA.length, g.teamB.length)}${saved ? ' · imported' : ''}`}</Label>
            </View>
            <ResultChip winner={g.winner} goalDifference={g.goalDifference} />
          </Pressable>
        )
      })}

      <Pressable accessibilityRole="button" disabled={busy} style={({ pressed }) => [s.add, pressed && { borderColor: color.sky }]}
        onPress={() => setOpen({ editing: false, draft: { date: nextDraftDate(all.map((g) => g.date), latest), teamA: [], teamB: [], winner: null, goalDifference: 0 } })}>
        <Icon name="plus" size={16} />
        <T weight="heading" tone="muted">{all.length === 0 ? 'Add a game' : 'Add another game'}</T>
      </Pressable>
      <T size={12.5} tone="faint" center style={{ marginTop: 12 }}>Each new game starts a week before the earliest one on the list.</T>

      {open && (
        <ImportGame leagueId={id} title={open.editing ? `Game ${all.length - all.findIndex((g) => g.date === open.draft.date)}` : 'New game'} draft={open.draft} editing={open.editing}
          roster={roster} latestMatchDay={latest} takenDates={all.filter((g) => g.date !== open.draft.date || !open.editing).map((g) => g.date)}
          onRosterChange={league.reload} onClose={() => setOpen(null)}
          onDelete={() => { setGames(drafts.filter((g) => g.date !== open.draft.date)); setOpen(null) }}
          onSave={(game) => { setGames([...drafts.filter((g) => g.date !== open.draft.date), game]); setOpen(null) }} />
      )}
    </SetupStep>
  )
}

function Tick({ at, text, games, style }: { at: number; text: string; games: number; style: object }) {
  return <Label track={0.12} tone={games >= at ? 'text' : 'ghost'} numberOfLines={1} style={[{ position: 'absolute' }, style]}>{text}</Label>
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface, padding: 16 },
  percent: { minWidth: 64, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderRadius: 8, paddingHorizontal: 8 },
  segment: { flex: 1, height: 8, borderRadius: 2 },
  game: { marginTop: 8, flexDirection: 'row', alignItems: 'center', gap: 12, borderWidth: 1, borderColor: color.border, borderRadius: 12, backgroundColor: color.surface, paddingHorizontal: 18, paddingVertical: 12 },
  add: { marginTop: 12, minHeight: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: 8 },
})
