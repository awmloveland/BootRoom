import type { AppLeague } from '@/lib/appTypes'
import { latestPlayedMatchDay, nextDraftDate, sidesFormat } from '@/components/new-league/confidence'
import { dayNameToIndex, getPlayedWeeks } from '@/lib/dates'
import type { Winner } from '@/lib/types'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import { openLeague } from '~/lib/lastLeague'
import { useApi } from '~/lib/useApi'
import { useDraft } from '~/lib/useDraft'
import { Button, Card, Chips, Field, Label, Notice, Pending, Row, T } from '~/ui'
import { Page } from '~/ui/Page'

interface Game { date: string; teamA: string[]; teamB: string[]; winner: NonNullable<Winner>; goalDifference: number }

export default function NewResults() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  const [games, setGames, clear] = useDraft<Game[]>(`draft:results:${slug}`, [])
  const [draft, setDraft] = useState<Game | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!league.data) return <Page title="Past results" back={() => openLeague(slug)}><Pending error={league.error} onRetry={league.refresh} /></Page>
  const { id, day, kickoff_time } = league.data.league
  const roster = league.data.players.map((p) => p.name).sort((a, b) => a.localeCompare(b))
  // A draft on a date the league already holds is an import whose reply was lost: it landed.
  const imported = getPlayedWeeks(league.data.weeks).map((w) => w.date)
  const drafts = games.filter((g) => !imported.includes(g.date))
  const taken = [...imported, ...drafts.map((g) => g.date)]
  // The import adds a player for any name it does not know, so hold back a game that lists someone since removed.
  const strangers = [...new Set(drafts.flatMap((g) => [...g.teamA, ...g.teamB]))].filter((n) => !roster.includes(n))
  const done = () => router.replace(`/new/live?slug=${slug}`)

  async function importAll() {
    setBusy(true)
    setError(null)
    try {
      if (drafts.length) await api(`/api/league/${id}/weeks/import`, 'POST', { games: drafts })
      await clear()
      done()
    } catch (err) {
      setError(saveFailed(err))
      league.refresh()
      setBusy(false)
    }
  }

  function cycle(name: string) {
    if (!draft) return
    const inA = draft.teamA.includes(name)
    const out = !inA && !draft.teamB.includes(name)
    setDraft({
      ...draft,
      teamA: out ? [...draft.teamA, name] : draft.teamA.filter((n) => n !== name),
      teamB: inA ? [...draft.teamB, name] : draft.teamB.filter((n) => n !== name),
    })
  }

  return (
    <Page title="Past results" back={() => openLeague(slug)}>
      <T tone="muted">Every game you add makes your first line-ups fairer. Five games is the sweet spot.</T>
      {drafts.map((g) => (
        <Card key={g.date}>
          <Row>
            <T style={{ flex: 1 }}>{`${g.date} · ${sidesFormat(g.teamA.length, g.teamB.length)} · ${g.winner === 'draw' ? 'Draw' : g.winner === 'teamA' ? 'Team A' : 'Team B'}`}</T>
            <Button small kind="danger" title="Remove" onPress={() => setGames(drafts.filter((d) => d !== g))} />
          </Row>
        </Card>
      ))}
      {draft ? (
        <Card>
          <Field label="Date (DD MMM YYYY)" value={draft.date} onChangeText={(date) => setDraft({ ...draft, date })} />
          <Label>{`Teams · A ${draft.teamA.length} v B ${draft.teamB.length}`}</Label>
          <T tone="faint" size={12}>Tap to move a player: not playing, Team A, Team B.</T>
          <Row style={{ flexWrap: 'wrap' }}>
            {roster.map((n) => {
              const side = draft.teamA.includes(n) ? 'A' : draft.teamB.includes(n) ? 'B' : ''
              return <Button key={n} small kind={side ? 'primary' : 'outline'} title={side ? `${side} · ${n}` : n} onPress={() => cycle(n)} />
            })}
          </Row>
          <Chips options={[{ value: 'teamA', label: 'Team A won' }, { value: 'draw', label: 'Draw' }, { value: 'teamB', label: 'Team B won' }]} value={draft.winner} onChange={(winner) => setDraft({ ...draft, winner })} />
          {draft.winner !== 'draw' && <Field label="Winning margin" value={String(draft.goalDifference || '')} keyboardType="number-pad" onChangeText={(v) => setDraft({ ...draft, goalDifference: Number(v.replace(/\D/g, '').slice(0, 2)) })} />}
          <Button title="Add game" disabled={!draft.teamA.length || !draft.teamB.length || taken.includes(draft.date)}
            onPress={() => { setGames([...drafts, { ...draft, goalDifference: draft.winner === 'draw' ? 0 : draft.goalDifference }]); setDraft(null) }} />
          <Button kind="link" title="Cancel" onPress={() => setDraft(null)} />
        </Card>
      ) : (
        <Button kind="outline" title={taken.length ? 'Add another game' : 'Add a game'}
          onPress={() => setDraft({ date: nextDraftDate(taken, latestPlayedMatchDay(dayNameToIndex(day), kickoff_time)), teamA: [], teamB: [], winner: 'teamA', goalDifference: 1 })} />
      )}
      <Button title={drafts.length ? `Import ${drafts.length} and finish` : 'Finish'} busy={busy} disabled={strangers.length > 0} onPress={importAll} />
      {strangers.length > 0 && <Notice tone="redLight">{`${strangers.join(', ')} ${strangers.length === 1 ? 'is' : 'are'} no longer in the league. Remove the game and add it again.`}</Notice>}
      <Notice tone="redLight">{error}</Notice>
    </Page>
  )
}
