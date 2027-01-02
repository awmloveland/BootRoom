// The free team picker: paste a list, get two even teams. Nothing leaves the
// phone, and no account is needed.
import { autoPick } from '@/lib/autoPick'
import { parsePickerList } from '@/lib/playerUtils'
import { ewptScore, manAdvantage, winCopy, winProbability } from '@/lib/rating'
import { buildPickerShareText } from '@/lib/shareText'
import type { Player, Strength } from '@/lib/types'
import { router } from 'expo-router'
import { useMemo, useState } from 'react'
import { Keyboard, View } from 'react-native'
import { saveDraft, SQUAD_KEY, type Squad } from '~/lib/useDraft'
import { Button, Card, Chips, Field, Label, Row, T } from '~/ui'
import { Page } from '~/ui/Page'
import { send } from '~/ui/share'
import { STRENGTHS } from '~/ui/TeamBuilder'

type Mark = { strength?: Strength; goalkeeper?: boolean }

/** The same repeatable random source as the website, so both make the same split. */
function steadyRandom() {
  let seed = 7
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

export default function TeamPicker() {
  const [text, setText] = useState('')
  const [marks, setMarks] = useState<Record<string, Mark>>({})
  const [picked, setPicked] = useState(false)
  const [index, setIndex] = useState(0)

  const players = useMemo(() => parsePickerList(text).map((p): Player => {
    const mark = marks[p.name.toLowerCase()]
    return {
      playerId: `picker|${p.name.toLowerCase()}`, name: p.name,
      played: 0, won: 0, drew: 0, lost: 0, timesTeamA: 0, timesTeamB: 0, winRate: 0, qualified: false, points: 0, recentForm: '',
      mentality: (mark?.goalkeeper ?? p.goalkeeper) ? 'goalkeeper' : 'balanced',
      strength: mark?.strength ?? 'average',
    }
  }), [text, marks])
  const ready = players.length >= 4 && players.length <= 30
  const suggestions = useMemo(
    () => (picked && ready ? autoPick(players, undefined, undefined, steadyRandom()).suggestions : []),
    [picked, ready, players],
  )
  const current = suggestions[index % Math.max(1, suggestions.length)]

  const side = (label: string, list: Player[], tone: 'sky' | 'violet') => (
    <View style={{ flex: 1, gap: 4 }}>
      <Label tone={tone}>{label}</Label>
      {list.map((p) => <T key={p.name}>{p.name}</T>)}
    </View>
  )

  return (
    <Page title="Team picker" back>
      <Field label="Who is playing?" value={text} onChangeText={(v) => { setText(v); setIndex(0) }} multiline autoCorrect={false}
        placeholder={'1. Alex\n2. Sam (GK)\n3. Jordan\n4. Priya'} style={{ minHeight: 180, textAlignVertical: 'top' }} />
      <T tone="faint" size={12}>Copy the list straight from your group chat. Put (GK) after your keepers.</T>
      {current ? (
        <Card>
          <Row style={{ alignItems: 'flex-start' }} gap={12}>{side('Team A', current.teamA, 'sky')}{side('Team B', current.teamB, 'violet')}</Row>
          <T center tone="muted">{winCopy(winProbability(ewptScore(current.teamA), ewptScore(current.teamB), manAdvantage(current.teamA.length, current.teamB.length))).text}</T>
          <Button title="Send to the group chat" onPress={() => send(buildPickerShareText(current.teamA.map((p) => p.name), current.teamB.map((p) => p.name)))} />
          {suggestions.length > 1 && <Button kind="outline" title="Shuffle" onPress={() => setIndex(index + 1)} />}
        </Card>
      ) : (
        <Button title={players.length > 30 ? '30 names is the most' : ready ? `Pick teams for ${players.length} players` : 'Add at least 4 names'} disabled={!ready} onPress={() => { Keyboard.dismiss(); setPicked(true) }} />
      )}
      {ready && <Button kind="outline" title="Save these players in a new league" onPress={async () => {
        const squad: Squad = {
          text: players.map((p) => p.name).join('\n'),
          marks: Object.fromEntries(players.map((p) => [p.name, { strength: p.strength ?? 'average', mentality: p.mentality }])),
        }
        await saveDraft(SQUAD_KEY, squad)
        router.push('/new')
      }} />}
      {players.length > 0 && <Label>Mark who is stronger for fairer teams</Label>}
      {players.map((p) => {
        const set = (change: Mark) => { setMarks((m) => ({ ...m, [p.name.toLowerCase()]: { ...m[p.name.toLowerCase()], ...change } })); setIndex(0) }
        return (
          <Card key={p.name}>
            <Row>
              <T weight="bold" style={{ flex: 1 }}>{p.name}</T>
              <Button small kind={p.mentality === 'goalkeeper' ? 'primary' : 'outline'} title="GK" onPress={() => set({ goalkeeper: p.mentality !== 'goalkeeper' })} />
            </Row>
            <Chips options={STRENGTHS} value={p.strength ?? 'average'} onChange={(strength) => set({ strength })} />
          </Card>
        )
      })}
    </Page>
  )
}
