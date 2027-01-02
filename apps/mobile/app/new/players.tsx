import type { AppLeague } from '@/lib/appTypes'
import { splitPastedNames } from '@/lib/playerUtils'
import type { Mentality, Strength } from '@/lib/types'
import { router, useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, saveFailed } from '~/lib/api'
import { openNewLeague } from '~/lib/lastLeague'
import { useApi } from '~/lib/useApi'
import { NO_SQUAD, SQUAD_KEY, useDraft } from '~/lib/useDraft'
import { Button, Card, Chips, Field, Label, Notice, Pending, T } from '~/ui'
import { Page } from '~/ui/Page'
import { MENTALITIES, STRENGTHS } from '~/ui/TeamBuilder'

export default function NewPlayers() {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const league = useApi<AppLeague>(`/api/app/league/${slug}`)
  const [{ text, marks }, setSquad, clear] = useDraft(SQUAD_KEY, NO_SQUAD)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!league.data) return <Page title="Who plays?" back={() => openNewLeague(slug)}><Pending error={league.error} onRetry={league.refresh} /></Page>
  const id = league.data.league.id
  const names = splitPastedNames(text).map((n) => n.replace(/^\d+[.):-]?\s*/, '').trim()).filter(Boolean)

  async function save() {
    setBusy(true)
    setError(null)
    try {
      await api(`/api/league/${id}/roster`, 'PUT', {
        players: names.map((name) => ({ name, strength: marks[name]?.strength ?? 'average', mentality: marks[name]?.mentality ?? 'balanced' })),
      })
      await clear()
      router.replace(`/new/results?slug=${slug}`)
    } catch (err) {
      setError(saveFailed(err))
      setBusy(false)
    }
  }

  return (
    <Page title="Who plays?" back={() => openNewLeague(slug)}>
      <Field label="Names" value={text} onChangeText={(v) => setSquad({ text: v, marks })} multiline autoCorrect={false} placeholder="One name per line, or paste from your group chat" style={{ minHeight: 160, textAlignVertical: 'top' }} />
      {names.length > 0 && <Label>{`${names.length} players · set how each one plays`}</Label>}
      {names.map((name) => {
        const set = (m: { strength?: Strength; mentality?: Mentality }) => setSquad({ text, marks: { ...marks, [name]: { ...marks[name], ...m } } })
        return (
          <Card key={name}>
            <T weight="bold">{name}</T>
            <Chips options={MENTALITIES} value={marks[name]?.mentality ?? 'balanced'} onChange={(mentality) => set({ mentality })} />
            <Chips options={STRENGTHS} value={marks[name]?.strength ?? 'average'} onChange={(strength) => set({ strength })} />
          </Card>
        )
      })}
      <Button title="Save players" busy={busy} disabled={names.length === 0} onPress={save} />
      <Button kind="link" title="Do this later" onPress={() => openNewLeague(slug)} />
      <Notice tone="redLight">{error}</Notice>
    </Page>
  )
}
