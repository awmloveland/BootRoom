import { autoPick } from '@/lib/autoPick'
import { enrichPlayersForRating, ewptScore, manAdvantage, winCopy, winProbability } from '@/lib/rating'
import type { Player } from '@/lib/types'
import { router } from 'expo-router'
import { useState } from 'react'
import { View } from 'react-native'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { Button, Card, Label, Row, T } from '~/ui'

export default function LineupLab() {
  return (
    <LeaguePage title="Line-up Lab" back bar={false}>
      {(view) => (view.isAuthenticated ? <Body {...view} /> : <Button title="Log in to try it" onPress={() => router.push('/sign-in')} />)}
    </LeaguePage>
  )
}

function Body({ players, weeks }: LeagueView) {
  const rated = enrichPlayersForRating(players, weeks).sort((a, b) => a.name.localeCompare(b.name))
  const [names, setNames] = useState<{ a: string[]; b: string[] }>({ a: [], b: [] })
  const pick = (list: string[]) => list.flatMap((n) => rated.find((p) => p.name === n) ?? [])
  const a = pick(names.a)
  const b = pick(names.b)
  const chosen = new Set([...names.a, ...names.b])

  function toggle(name: string) {
    setNames((t) => chosen.has(name)
      ? { a: t.a.filter((n) => n !== name), b: t.b.filter((n) => n !== name) }
      : t.a.length <= t.b.length ? { ...t, a: [...t.a, name] } : { ...t, b: [...t.b, name] })
  }

  function balance() {
    const all = [...a, ...b]
    const best = autoPick(all, undefined, new Set(all.filter((p) => p.played === 0).map((p) => p.playerId))).suggestions[0]
    if (best) setNames({ a: best.teamA.map((p) => p.name), b: best.teamB.map((p) => p.name) })
  }

  const odds = a.length >= 2 && b.length >= 2
    ? winCopy(winProbability(ewptScore(a), ewptScore(b), manAdvantage(a.length, b.length)))
    : null
  const side = (label: string, list: Player[], tone: 'sky' | 'violet') => (
    <View style={{ flex: 1, gap: 4 }}>
      <Label tone={tone}>{`${label} · ${list.length}`}</Label>
      {list.map((p) => <Button key={p.name} small kind="outline" title={p.name} onPress={() => toggle(p.name)} />)}
    </View>
  )

  return (
    <>
      <T tone="muted">Try out teams and see the odds. Nothing here is saved.</T>
      <Card>
        <Row style={{ alignItems: 'flex-start' }} gap={10}>{side('Team A', a, 'sky')}{side('Team B', b, 'violet')}</Row>
        <T center tone={odds ? 'text' : 'faint'}>{odds ? odds.text : 'Add at least two players a side.'}</T>
        <Row>
          <Button small title="Auto balance" style={{ flex: 1 }} disabled={chosen.size < 2} onPress={balance} />
          <Button small kind="outline" title="Clear" onPress={() => setNames({ a: [], b: [] })} />
        </Row>
      </Card>
      <Row style={{ flexWrap: 'wrap' }}>
        {rated.map((p) => <Button key={p.name} small kind={chosen.has(p.name) ? 'primary' : 'outline'} title={p.name} onPress={() => toggle(p.name)} />)}
      </Row>
    </>
  )
}
