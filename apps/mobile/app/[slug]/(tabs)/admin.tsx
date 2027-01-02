// Fees: who still owes for the pitch, a tick for each person who has paid, and the price of a game.
import type { AppLeagueMoney } from '@/lib/appTypes'
import { buildShareText, computeFees, formatMoney, isChargeable, type PaymentMap, presetSummaries, shortWeekDate, weeksSinceCreation } from '@/lib/fees'
import type { FeePreset, PlayerBalance, WeekFeeRow } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { haptic } from '~/lib/haptics'
import { useApi } from '~/lib/useApi'
import { Avatar, Button, color, Field, H, Icon, Label, ListRow, Notice, Panel, Pending, Row, ShareButton, T } from '~/ui'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { send } from '~/ui/share'
import { Sheet } from '~/ui/Sheet'

export default function Fees() {
  return <LeaguePage title="Fees" bar={false}>{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Only admins can see this.</T>)}</LeaguePage>
}

const players = (n: number) => `${n} ${n === 1 ? 'player' : 'players'}`

function Body({ league, weeks }: LeagueView) {
  const money = useApi<AppLeagueMoney>(`/api/app/league/${encodeURIComponent(league.slug)}/money`)
  const [preset, setPreset] = useState<Exclude<FeePreset, 'custom'>>('30')
  /** Ticks the server has not confirmed yet, so each one shows at once. */
  const [ticks, setTicks] = useState<PaymentMap>({})
  const [choosing, setChoosing] = useState(false)
  const [person, setPerson] = useState<string | null>(null)
  /** The game whose price is open, or the usual price. */
  const [pricing, setPricing] = useState<WeekFeeRow | 'default' | null>(null)
  const [error, setError] = useState<string | null>(null)

  if (!money.data) return <Pending error={money.error} onRetry={money.refresh} />
  const { fees, payments, defaultFee } = money.data
  const since = weeksSinceCreation(weeks, league.created_at)
  const data = computeFees(since, fees, { ...payments, ...ticks }, defaultFee, { preset })
  const everyone = [...data.debtors, ...data.settled]
  const { owed, collected, expected, playedGames } = data.totals
  const costs = new Set(data.games.filter((g) => isChargeable(g.status)).map((g) => g.cost))
  const latest = data.games.find((g) => isChargeable(g.status))
  const paidLatest = latest ? everyone.flatMap((p) => p.entries.filter((e) => e.weekId === latest.weekId && e.paid)).sort((a, b) => a.payer.localeCompare(b.payer)) : []
  const base = `/api/league/${league.id}`

  async function tick(keys: string[], paid: boolean, save: () => Promise<unknown>) {
    if (paid) haptic.crisp()
    setError(null)
    setTicks((old) => ({ ...old, ...Object.fromEntries(keys.map((k) => [k, paid])) }))
    try {
      await save()
      await money.reload()
    } catch (err) {
      setError(saveFailed(err))
    }
    setTicks((old) => Object.fromEntries(Object.entries(old).filter(([k]) => !keys.includes(k))))
  }

  const settle = (p: PlayerBalance) => {
    const unpaid = p.entries.filter((e) => !e.paid)
    return tick(unpaid.map((e) => e.key), true, () => api(`${base}/payments/settle`, 'POST', { player: p.name, weekIds: [...new Set(unpaid.map((e) => e.weekId))] }))
  }
  const mark = (e: PlayerBalance['entries'][number]) => tick([e.key], !e.paid, () => api(`${base}/weeks/${e.weekId}/payments`, 'PUT', { payer: e.payer, paid: !e.paid }))

  const open = everyone.find((p) => p.name === person)

  return (
    <>
      <Panel>
        <Row style={s.band}>
          <Label size={11}>Still to collect</Label>
          <Pressable accessibilityRole="button" accessibilityLabel={`${data.range.label}, change`} onPress={() => setChoosing(true)} style={s.range}>
            <H header={false} size={15}>{data.range.label}</H>
            <Icon name="chevron-down" size={16} tint={color.muted} stroke={2.2} />
          </Pressable>
        </Row>
        <View style={{ padding: 16 }}>
          <Row style={{ flexWrap: 'wrap', minHeight: 44 }}>
            <H size={44} maxFontSizeMultiplier={1.1} style={{ flexGrow: 1, lineHeight: 48 }}>{formatMoney(owed)}</H>
            {owed > 0 && <ShareButton kind="primary" title="Send a reminder" onPress={() => send(buildShareText(data, league.name))} />}
          </Row>
          <View style={s.track}><View style={{ height: 8, width: `${expected ? (collected / expected) * 100 : 0}%`, backgroundColor: color.lime }} /></View>
          <Row style={{ justifyContent: 'space-between' }}>
            <Label size={11} tone="lime">{`${formatMoney(collected)} in`}</Label>
            <Label size={11}>{`${playedGames} ${playedGames === 1 ? 'game' : 'games'}${costs.size === 1 ? ` · ${formatMoney([...costs][0])} each` : ''}`}</Label>
          </Row>
        </View>
      </Panel>
      <Notice tone="redLight">{error}</Notice>

      {data.debtors.length > 0 && (
        <Panel title="Who owes" right={players(data.debtors.length)}>
          {data.debtors.map((p, i) => {
            const dates = [...new Set(p.entries.filter((e) => !e.paid).map((e) => shortWeekDate(e.date)))]
            return (
              <ListRow key={p.name} line={i > 0} minHeight={66} chevron={false} onPress={() => setPerson(p.name)} style={{ paddingRight: 8 }} left={<Avatar name={p.name} />} label={`${p.name} owes ${formatMoney(p.owed)}`}
                title={<T weight="bold" size={15} tone="text" numberOfLines={1}>{p.name}</T>}
                sub={<Label track={0.06} numberOfLines={1}>{dates.length > 3 ? `${dates.slice(0, 2).join(', ')} and ${dates.length - 2} more` : dates.join(', ')}</Label>}
                right={<><H header={false} size={19}>{formatMoney(p.owed)}</H><Tick label={`Mark ${p.name} as paid`} onPress={() => settle(p)} /></>} />
            )
          })}
        </Panel>
      )}
      {owed === 0 && <T tone="muted" center style={{ paddingVertical: 12 }}>{playedGames ? 'Everyone has paid.' : 'No games in this time.'}</T>}

      {latest && paidLatest.length > 0 && (
        <Panel title={`Paid for ${shortWeekDate(latest.date)}`} right={players(paidLatest.length)}>
          {paidLatest.map((e, i) => (
            <ListRow key={e.key} line={i > 0} minHeight={56} style={{ paddingRight: 8 }} left={<Avatar name={e.payer} size={38} />} title={<T weight="bold" size={15} tone="text" numberOfLines={1}>{e.payer}</T>}
              right={<><H header={false} size={18} tone="muted">{formatMoney(e.cost)}</H><Tick on label={`${e.payer} has paid`} onPress={() => mark(e)} /></>} />
          ))}
        </Panel>
      )}

      <Panel title="Price of a game">
        <ListRow line={false} title="Usual price" sub="For each player" right={<H header={false} size={18}>{formatMoney(defaultFee)}</H>} onPress={() => setPricing('default')} />
        {data.games.map((g) => {
          const off = g.status === 'cancelled'
          return (
            <ListRow key={g.weekId} title={`Week ${g.week}`} sub={off ? `${shortWeekDate(g.date)} · Cancelled` : `${shortWeekDate(g.date)} · ${g.paid} of ${g.payers} paid`}
              right={!off && <H header={false} size={18} tone={g.overridden ? 'skyLight' : 'muted'}>{formatMoney(g.cost)}</H>} onPress={off ? undefined : () => setPricing(g)} />
          )
        })}
      </Panel>

      {choosing && (
        <Sheet title="Show fees from" onClose={() => setChoosing(false)}>
          <Panel>
            {presetSummaries(since).map((p, i) => (
              <ListRow key={p.preset} line={i > 0} chevron={false} title={p.label} sub={`${p.games} ${p.games === 1 ? 'game' : 'games'}${p.games ? ` · ${p.span}` : ''}`}
                right={p.preset === preset && <Icon name="check" size={20} tint={color.sky} stroke={2.4} />}
                onPress={() => { setPreset(p.preset); setChoosing(false) }} />
            ))}
          </Panel>
        </Sheet>
      )}
      {open && (
        <Sheet title={open.name} meta={open.owed > 0 ? `Owes ${formatMoney(open.owed)}` : 'All paid'} left={<Avatar name={open.name} size={52} />} onClose={() => setPerson(null)}>
          <Panel>
            {[...open.entries].sort((a, b) => b.week - a.week || a.payer.localeCompare(b.payer)).map((e, i) => (
              <ListRow key={e.key} line={i > 0} style={{ paddingRight: 8 }} title={`Week ${e.week}`} sub={`${shortWeekDate(e.date)}${e.guest ? ` · ${e.payer}` : ''}`}
                right={<><H header={false} size={18} tone={e.paid ? 'muted' : 'text'}>{formatMoney(e.cost)}</H><Tick on={e.paid} label={`Week ${e.week} paid`} onPress={() => mark(e)} /></>} />
            ))}
          </Panel>
          {open.owed > 0 && <Button title="Mark all as paid" onPress={() => settle(open)} />}
        </Sheet>
      )}
      {pricing && <PriceSheet game={pricing === 'default' ? null : pricing} price={pricing === 'default' ? defaultFee : pricing.cost} usual={defaultFee} base={base} onSaved={money.reload} onClose={() => setPricing(null)} />}
    </>
  )
}

/** The round tick of each row: one tap when someone has paid, another to take it back. */
function Tick({ on, label, onPress }: { on?: boolean; label: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: !!on }} accessibilityLabel={label} onPress={onPress} style={s.tickTarget}>
      <View style={[s.tick, on && { borderColor: color.lime, backgroundColor: color.lime }]}><Icon name="check" size={14} tint={on ? color.limeInk : color.muted} stroke={3} /></View>
    </Pressable>
  )
}

function PriceSheet({ game, price, usual, base, onSaved, onClose }: { game: WeekFeeRow | null; price: number; usual: number; base: string; onSaved: () => Promise<void>; onClose: () => void }) {
  const [fee, setFee] = useState(String(price))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const amount = Number(fee.replace(',', '.'))
  const valid = fee.trim() !== '' && Number.isFinite(amount) && amount >= 0

  async function save(path: string, method: string, body?: unknown) {
    setBusy(true)
    setError(null)
    try {
      await api(`${base}${path}`, method, body)
      await onSaved()
      onClose()
    } catch (err) {
      setError(saveFailed(err))
      setBusy(false)
    }
  }

  return (
    <Sheet title={game ? `Week ${game.week} price` : 'Usual price'} meta={game ? 'Changes this game only.' : 'For every game without a price of its own.'} onClose={onClose}>
      <Field label="Pounds for each player" value={fee} onChangeText={setFee} keyboardType="decimal-pad" />
      <Button title="Save" busy={busy} disabled={!valid} onPress={() => (game ? save(`/weeks/${game.weekId}/fee`, 'PUT', { fee: amount }) : save('/fees', 'PATCH', { defaultFee: amount }))} />
      {game?.overridden && <Button kind="link" title={`Use the usual ${formatMoney(usual)}`} disabled={busy} onPress={() => save(`/weeks/${game.weekId}/fee`, 'DELETE')} />}
      <Notice tone="redLight">{error}</Notice>
    </Sheet>
  )
}

const s = StyleSheet.create({
  band: { justifyContent: 'space-between', paddingLeft: 16, paddingRight: 4, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  range: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 12 },
  track: { height: 8, borderRadius: 4, overflow: 'hidden', backgroundColor: 'rgba(120,120,128,.28)', marginTop: 15, marginBottom: 9 },
  tickTarget: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
})
