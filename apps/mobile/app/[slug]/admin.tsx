// Money: who owes what, and the fee per game.
import type { AppLeagueMoney } from '@/lib/appTypes'
import { buildShareText, computeFees, FEE_PRESETS, formatMoney, weeksSinceCreation } from '@/lib/fees'
import type { FeePreset, PlayerBalance, WeekFeeRow } from '@/lib/types'
import { useLocalSearchParams } from 'expo-router'
import { useState } from 'react'
import { api, errorText } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { Button, Card, Chips, Field, Label, Notice, Pending, Row, Sheet, T } from '~/ui'
import { send } from '~/ui/share'

export default function Money() {
  return <LeagueScreen title="Admin">{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Admins only.</T>)}</LeagueScreen>
}

function Body({ league, weeks }: LeagueView) {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const money = useApi<AppLeagueMoney>(`/api/app/league/${slug}/money`)
  const [preset, setPreset] = useState<Exclude<FeePreset, 'custom'>>('30')
  const [open, setOpen] = useState<string | null>(null)
  const [week, setWeek] = useState<WeekFeeRow | null>(null)
  const [fee, setFee] = useState('')
  const [editingDefault, setEditingDefault] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!money.data) return <Pending error={money.error} onRetry={money.refresh} />
  const { fees, payments, defaultFee } = money.data
  const data = computeFees(weeksSinceCreation(weeks, league.created_at), fees, payments, defaultFee, { preset })
  const base = `/api/league/${league.id}`

  async function write(path: string, method: string, body?: unknown) {
    setBusy(true)
    setError(null)
    try {
      await api(`${base}${path}`, method, body)
      await money.reload()
      setBusy(false)
      return true
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
      return false
    }
  }

  const amount = Number(fee.replace(',', '.'))
  const validFee = fee.trim() !== '' && Number.isFinite(amount) && amount >= 0

  const person = (p: PlayerBalance) => (
    <Card key={p.name} onPress={() => setOpen(open === p.name ? null : p.name)} label={p.name}>
      <Row>
        <T weight="bold" style={{ flex: 1 }}>{p.name}</T>
        <T weight="mono" tone={p.owed > 0 ? 'amber' : 'lime'}>{p.owed > 0 ? formatMoney(p.owed) : 'Paid up'}</T>
      </Row>
      {open === p.name && (
        <>
          {p.entries.map((e) => (
            <Row key={e.key}>
              <T style={{ flex: 1 }} size={13}>{`${e.date}${e.guest ? ` · ${e.payer}` : ''} · ${formatMoney(e.cost)}`}</T>
              <Button small kind={e.paid ? 'primary' : 'outline'} title={e.paid ? 'Paid' : 'Mark paid'} disabled={busy}
                onPress={() => write(`/weeks/${e.weekId}/payments`, 'PUT', { payer: e.payer, paid: !e.paid })} />
            </Row>
          ))}
          {p.owed > 0 && (
            <Button title="Mark all paid" busy={busy} onPress={() => write('/payments/settle', 'POST', {
              player: p.name, weekIds: [...new Set(p.entries.filter((e) => !e.paid).map((e) => e.weekId))],
            })} />
          )}
        </>
      )}
    </Card>
  )

  return (
    <>
      <Chips options={FEE_PRESETS.map((p) => ({ value: p.preset, label: p.label }))} value={preset} onChange={setPreset} />
      <Card>
        <Label>{`Outstanding · ${data.span}`}</Label>
        <T weight="heading" size={32} tone="text">{formatMoney(data.totals.owed)}</T>
        <T tone="muted" size={13}>{`${formatMoney(data.totals.collected)} collected of ${formatMoney(data.totals.expected)}`}</T>
        <Button small kind="outline" title="Share summary" onPress={() => send(buildShareText(data, league.name))} />
        <Button small kind="quiet" title={`Default fee ${formatMoney(defaultFee)} · change`} onPress={() => { setFee(String(defaultFee)); setEditingDefault(true) }} />
      </Card>
      <Notice tone="red">{error}</Notice>
      {data.debtors.map(person)}
      {data.settled.length > 0 && <Label>Settled</Label>}
      {data.settled.map(person)}
      {data.games.length > 0 && <Label>Games</Label>}
      {data.games.map((g) => (
        <Card key={g.weekId} label={`Week ${g.week}`} onPress={g.status === 'cancelled' ? undefined : () => { setFee(String(g.cost)); setWeek(g) }}>
          <Row>
            <T style={{ flex: 1 }}>{`Week ${g.week} · ${g.date}`}</T>
            <T weight="mono" tone={g.status === 'cancelled' ? 'faint' : 'text2'}>
              {g.status === 'cancelled' ? 'Cancelled' : `${formatMoney(g.cost)} · ${g.paid}/${g.payers}`}
            </T>
          </Row>
        </Card>
      ))}

      <Sheet visible={!!week || editingDefault} title={week ? `Week ${week.week} fee` : 'Default fee per player'}
        onClose={() => { setWeek(null); setEditingDefault(false) }}>
        <Field label="Pounds per player" value={fee} onChangeText={setFee} keyboardType="decimal-pad" />
        <Button title="Save" busy={busy} disabled={!validFee} onPress={async () => {
          const ok = week
            ? await write(`/weeks/${week.weekId}/fee`, 'PUT', { fee: amount })
            : await write('/fees', 'PATCH', { defaultFee: amount })
          if (ok) { setWeek(null); setEditingDefault(false) }
        }} />
        {week?.overridden && <Button kind="outline" title="Use the default" onPress={async () => { if (await write(`/weeks/${week.weekId}/fee`, 'DELETE')) setWeek(null) }} />}
      </Sheet>
    </>
  )
}
