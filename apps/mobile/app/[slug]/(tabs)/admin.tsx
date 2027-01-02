// Fees, laid out as on the website's Admin page: the dates, what is still owed, who owes it, who has paid, and each game with its price.
import type { AppLeagueMoney } from '@/lib/appTypes'
import { formatWeekDate, leagueNow, parseWeekDate } from '@/lib/dates'
import { buildShareText, computeFees, type FeeRangeInput, formatMoney, fromIsoDate, isChargeable, isoDate, longWeekDate, type PaymentMap, presetSummaries, shortWeekDate, weeksSinceCreation } from '@/lib/fees'
import type { AdminMoneyData, FeeEntry, PlayerBalance, Week, WeekFeeRow } from '@/lib/types'
import AsyncStorage from '@react-native-async-storage/async-storage'
import * as Clipboard from 'expo-clipboard'
import { useEffect, useState } from 'react'
import { Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { api, saveFailed } from '~/lib/api'
import { haptic } from '~/lib/haptics'
import { useApi } from '~/lib/useApi'
import { alpha, Button, color, Field, H, Icon, Label, Notice, Panel, Pending, radius, Row, ShareButton, T, Tip, type Tone } from '~/ui'
import { Calendar } from '~/ui/Calendar'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { send } from '~/ui/share'
import { Sheet } from '~/ui/Sheet'

export default function Fees() {
  return <LeaguePage title="Fees" bar={false}>{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Only admins can see this.</T>)}</LeaguePage>
}

/** What the website calls a custom range. */
const rangeLabel = (data: AdminMoneyData) => (data.range.preset === 'custom' ? 'Your own dates' : data.range.label)
const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`
/** '4 Jun', with the year when it is not this one. */
const gameDate = (date: string) => (date.endsWith(String(leagueNow().getFullYear())) ? shortWeekDate(date) : longWeekDate(date))

function Body({ league, weeks }: LeagueView) {
  const money = useApi<AppLeagueMoney>(`/api/app/league/${encodeURIComponent(league.slug)}/money`)
  const [range, setRange] = useState<FeeRangeInput>({ preset: '30' })
  /** Ticks the server has not confirmed yet, so each one shows at once. */
  const [ticks, setTicks] = useState<PaymentMap>({})
  const [person, setPerson] = useState<string | null>(null)
  const [sheet, setSheet] = useState<'dates' | 'share' | null>(null)
  /** The game whose price is open, or the usual price. */
  const [pricing, setPricing] = useState<WeekFeeRow | 'default' | null>(null)
  const [error, setError] = useState<string | null>(null)
  const tip = useTip('fees-tip-closed')

  if (!money.data) return <Pending error={money.error} onRetry={money.refresh} />
  const { fees, payments, defaultFee } = money.data
  const since = weeksSinceCreation(weeks, league.created_at)
  const data = computeFees(since, fees, { ...payments, ...ticks }, defaultFee, range, leagueNow())
  const { owed, playedGames } = data.totals
  const played = data.games.filter((g) => isChargeable(g.status)).length
  const cancelled = data.games.length - played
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
    setPerson(null)
    return tick(unpaid.map((e) => e.key), true, () => api(`${base}/payments/settle`, 'POST', { player: p.name, weekIds: [...new Set(unpaid.map((e) => e.weekId))] }))
  }
  const mark = (e: FeeEntry) => tick([e.key], !e.paid, () => api(`${base}/weeks/${e.weekId}/payments`, 'PUT', { payer: e.payer, paid: !e.paid }))
  const row = (p: PlayerBalance) => ({ p, open: person === p.name, onOpen: () => setPerson(person === p.name ? null : p.name), onMark: mark, onSettle: () => settle(p) })

  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${rangeLabel(data)}, ${data.span}. Change the dates`} onPress={() => setSheet('dates')} style={({ pressed }) => [s.dates, pressed && { borderColor: color.borderActive }]}>
        <Icon name="calendar" size={18} tint={color.sky} />
        <View style={s.datesText}>
          <H header={false}>{rangeLabel(data)}</H>
          <Label track={0.04} numberOfLines={1}>{data.span.replace(/ \d{4}$/, '')}</Label>
        </View>
        <Icon name="chevron-down" size={18} tint={color.muted} stroke={2.2} />
      </Pressable>

      <Outstanding data={data} onShare={() => setSheet('share')} onPrice={() => setPricing('default')} />
      <Notice tone="redLight">{error}</Notice>

      <Group title="Who owes" meta={data.debtors.length ? `${plural(data.debtors.length, 'player')} · ${formatMoney(owed)}` : 'Nothing owed'}
        tip={data.debtors.length > 0 && tip.open && <Tip onClose={tip.close}>Tap a name to tick off one game at a time. Guests are owed by whoever brought them.</Tip>}>
        {data.debtors.map((p, i) => <Debtor key={p.name} first={i === 0} {...row(p)} />)}
        {data.debtors.length === 0 && (
          <View style={s.square}>
            <H header={false} size={17} tone={playedGames ? 'lime' : 'muted'}>{playedGames ? 'All square' : 'No games'}</H>
            <T tone="muted" center>{playedGames ? 'Nobody owes anything for these games.' : 'Nothing was played on these dates.'}</T>
          </View>
        )}
      </Group>

      {data.settled.length > 0 && (
        <Group title="Settled" meta={plural(data.settled.length, 'player')}>
          {data.settled.map((p, i) => <Settled key={p.name} first={i === 0} {...row(p)} />)}
        </Group>
      )}

      {data.games.length > 0 && (
        <Group title="Games" meta={`${played} played${cancelled ? ` · ${cancelled} cancelled` : ''}`}>
          <Row gap={10} style={s.gamesHead}>
            <Label size={10} tone="faint" style={{ flex: 1 }}>Game</Label>
            <Label size={10} tone="faint" style={s.paidCol}>Paid</Label>
            <Label size={10} track={0.04} tone="faint" maxFontSizeMultiplier={1.1} style={s.priceCol}>Per player</Label>
          </Row>
          {data.games.map((g, i) => <Game key={g.weekId} g={g} first={i === 0} onPrice={() => setPricing(g)} />)}
        </Group>
      )}

      {sheet === 'dates' && <DatesSheet weeks={since} data={data} onChange={setRange} onClose={() => setSheet(null)} />}
      {sheet === 'share' && <ShareSheet text={buildShareText(data, league.name)} onClose={() => setSheet(null)} />}
      {pricing && <PriceSheet game={pricing === 'default' ? null : pricing} price={pricing === 'default' ? defaultFee : pricing.cost} usual={defaultFee} base={base} onSaved={money.reload} onClose={() => setPricing(null)} />}
    </>
  )
}

/** A tip that stays away on this phone once it has been closed. */
function useTip(key: string) {
  const [open, setOpen] = useState(false)
  useEffect(() => { AsyncStorage.getItem(key).then((closed) => setOpen(!closed)).catch(() => {}) }, [key])
  return { open, close: () => { setOpen(false); AsyncStorage.setItem(key, '1').catch(() => {}) } }
}

function Outstanding({ data, onShare, onPrice }: { data: AdminMoneyData; onShare: () => void; onPrice: () => void }) {
  const { owed, collected, expected, playedGames } = data.totals
  return (
    <Panel title="Outstanding" right={plural(playedGames, 'game')}>
      <View style={{ padding: 16 }}>
        <Row style={{ flexWrap: 'wrap', justifyContent: 'space-between' }}>
          <View style={{ gap: 4 }}>
            <H size={44} tone={owed > 0 ? 'red' : 'lime'} maxFontSizeMultiplier={1.1} style={{ lineHeight: 50 }}>{formatMoney(owed)}</H>
            <Label>{owed > 0 ? `Owed by ${plural(data.debtors.length, 'player')}` : playedGames ? 'Everyone has paid' : 'No games'}</Label>
          </View>
          {owed > 0 && <ShareButton kind="primary" title="Share breakdown" onPress={onShare} />}
        </Row>
        <View style={s.rule} />
        <Row gap={12} style={{ alignItems: 'flex-start' }}>
          <Stat label="Games"><H header={false} size={20} maxFontSizeMultiplier={1.2}>{playedGames}</H></Stat>
          <Stat label="Collected" grow>
            <H header={false} size={20} tone="lime" maxFontSizeMultiplier={1.2}>{formatMoney(collected)}</H>
            <T size={13} tone="muted" maxFontSizeMultiplier={1.2} numberOfLines={1} style={{ flexShrink: 1 }}>{`of ${formatMoney(expected)}`}</T>
          </Stat>
          <Stat label="Per player">
            <Pressable accessibilityRole="button" accessibilityLabel={`Usual price, ${formatMoney(data.defaultFee)} per player. Change`} onPress={onPrice} hitSlop={2} style={({ pressed }) => [s.usual, pressed && { borderColor: color.sky }]}>
              <H header={false} size={18} maxFontSizeMultiplier={1.2}>{formatMoney(data.defaultFee)}</H>
              <Icon name="pencil" size={14} tint={color.muted} />
            </Pressable>
          </Stat>
        </Row>
        <View style={[s.bar, { height: 8, marginTop: 13 }]}><View style={{ height: 8, width: `${expected ? (collected / expected) * 100 : 0}%`, backgroundColor: color.lime }} /></View>
      </View>
    </Panel>
  )
}

function Stat({ label, grow, children }: { label: string; grow?: boolean; children: React.ReactNode }) {
  return <View style={{ flex: grow ? 1 : undefined, minWidth: grow ? 0 : 62 }}><Label size={10} tone="faint" maxFontSizeMultiplier={1.2}>{label}</Label><Row gap={5} style={{ minHeight: 44 }}>{children}</Row></View>
}

/** A heading with a count beside it, over one card of rows. */
function Group({ title, meta, tip, children }: { title: string; meta: string; tip?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 12, gap: 10 }}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4 }}><H size={18}>{title}</H><Label size={10} style={{ flexShrink: 1 }}>{meta}</Label></Row>
      {tip}
      <Panel>{children}</Panel>
    </View>
  )
}

interface PersonRow { p: PlayerBalance; first: boolean; open: boolean; onOpen: () => void; onMark: (e: FeeEntry) => void; onSettle: () => void }

function Debtor({ p, first, open, onOpen, onMark, onSettle }: PersonRow) {
  const unpaid = p.entries.filter((e) => !e.paid)
  const guests = unpaid.filter((e) => e.guest).length
  const note = `${unpaid.length - guests} of ${plural(p.games, 'game')} unpaid${guests ? ` · ${plural(guests, 'guest')}` : ''}`
  return (
    <View style={[!first && s.line, open && { backgroundColor: color.surface2 }]}>
      <Row gap={0}>
        <Pressable accessibilityRole="button" accessibilityLabel={`${p.name} owes ${formatMoney(p.owed)}, ${note}`} accessibilityState={{ expanded: open }} onPress={onOpen} style={({ pressed }) => [s.person, pressed && { opacity: 0.7 }]}>
          <View style={{ flex: 1, gap: 2 }}>
            <Row gap={6}><H header={false} numberOfLines={1} style={{ flexShrink: 1 }}>{p.name}</H><Arrow open={open} /></Row>
            <Label size={10} track={0.07}>{note}</Label>
          </View>
          <H header={false} size={23} tone="red" maxFontSizeMultiplier={1.2}>{formatMoney(p.owed)}</H>
        </Pressable>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: false }} accessibilityLabel={`Mark ${p.name} as paid`} onPress={onSettle} style={s.tickTarget}><Tick /></Pressable>
      </Row>
      {open && (
        <View style={s.inside}>
          <Row style={{ justifyContent: 'space-between', paddingTop: 11, paddingBottom: 7 }}><Label size={10} tone="faint">Games</Label><Label size={10} tone="faint">Paid</Label></Row>
          <Entries p={p} onMark={onMark} />
          <Pressable accessibilityRole="button" onPress={onSettle} style={({ pressed }) => [s.markAll, pressed && { backgroundColor: alpha(color.lime, 20) }]}>
            <Icon name="check" size={17} tint={color.lime} stroke={2.4} />
            <T weight="heading" size={15} tone="lime">{`Mark ${unpaid.length > 1 ? 'all ' : ''}${formatMoney(p.owed)} as paid`}</T>
          </Pressable>
        </View>
      )}
    </View>
  )
}

function Settled({ p, first, open, onOpen, onMark }: PersonRow) {
  return (
    <View style={[!first && s.line, open && { backgroundColor: color.surface2 }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`${p.name}, ${plural(p.games, 'game')}, paid`} accessibilityState={{ expanded: open }} onPress={onOpen} style={({ pressed }) => [s.person, { minHeight: 50, paddingRight: 16, gap: 10 }, pressed && { opacity: 0.7 }]}>
        <H header={false} size={15} tone="text3" numberOfLines={1} style={{ flex: 1 }}>{p.name}</H>
        <Label size={10} tone="faint">{plural(p.games, 'game')}</Label>
        <View style={s.paidBadge}><Label size={10} tone="lime">Paid</Label></View>
        <Arrow open={open} />
      </Pressable>
      {open && (
        <View style={[s.inside, { paddingTop: 8 }]}>
          <Entries p={p} onMark={onMark} />
          <T size={13} tone="muted" style={{ marginTop: 7 }}>Untick a game to move it back to owed.</T>
        </View>
      )}
    </View>
  )
}

/** Each of someone's games, newest first. They keep their places as they are ticked. */
function Entries({ p, onMark }: { p: PlayerBalance; onMark: (e: FeeEntry) => void }) {
  const at = (e: FeeEntry) => parseWeekDate(e.date).getTime()
  return [...p.entries].sort((a, b) => at(b) - at(a) || Number(a.guest) - Number(b.guest) || a.payer.localeCompare(b.payer)).map((e) => (
    <Pressable key={e.key} accessibilityRole="checkbox" accessibilityState={{ checked: e.paid }} accessibilityLabel={`${gameDate(e.date)}${e.guest ? ', guest' : ''}, ${formatMoney(e.cost)}`} onPress={() => onMark(e)} style={({ pressed }) => [s.entry, !e.paid && { backgroundColor: alpha(color.red, 8) }, pressed && { opacity: 0.7 }]}>
      <T weight={e.paid ? 'bodyMedium' : 'bold'} size={15} tone={e.paid ? 'muted' : 'text'} numberOfLines={1} style={{ flex: 1 }}>{`${gameDate(e.date)}${e.guest ? ' +1' : ''}`}</T>
      <Label size={10} tone="faint">{`Week ${e.week}`}</Label>
      <H header={false} size={17} tone={e.paid ? 'muted' : 'red'} maxFontSizeMultiplier={1.2}>{formatMoney(e.cost)}</H>
      <Tick on={e.paid} />
    </Pressable>
  ))
}

const Arrow = ({ open }: { open: boolean }) => <View style={open && { transform: [{ rotate: '180deg' }] }}><Icon name="chevron-down" size={17} tint={color.faint} stroke={2.2} /></View>

function Tick({ on }: { on?: boolean }) {
  return <View style={[s.tick, on && { borderColor: color.lime, backgroundColor: color.lime }]}><Icon name="check" size={14} tint={on ? color.limeInk : color.muted} stroke={3} /></View>
}

function Game({ g, first, onPrice }: { g: WeekFeeRow; first: boolean; onPrice: () => void }) {
  const off = !isChargeable(g.status)
  const all = g.payers > 0 && g.paid === g.payers
  const tone: Tone = all ? 'lime' : g.paid === 0 ? 'red' : 'text'
  const who = g.guests ? `${g.players} + ${plural(g.guests, 'guest')}` : plural(g.players, 'player')
  return (
    <Row gap={10} style={[s.game, !first && s.line, off && { opacity: 0.55, minHeight: 56 }]}>
      <View style={{ flex: 1, gap: 2 }}>
        <H header={false}>{gameDate(g.date)}</H>
        <Label size={10} track={0.04}>{`Wk ${g.week} · ${off ? 'Cancelled' : who}${g.status === 'dnf' ? ' · DNF' : ''}`}</Label>
      </View>
      {!off && (
        <>
          <View accessible accessibilityLabel={`${g.paid} of ${g.payers} paid`} style={[s.paidCol, { gap: 5 }]}>
            <Label size={11} track={0.04} tone={tone} maxFontSizeMultiplier={1.1}>{`${g.paid} of ${g.payers}`}</Label>
            <View style={[s.bar, { height: 5 }]}><View style={{ height: 5, width: `${g.payers ? (g.paid / g.payers) * 100 : 0}%`, backgroundColor: all ? color.lime : color.sky }} /></View>
          </View>
          <View style={s.priceCol}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Price for Week ${g.week}, ${formatMoney(g.cost)}${g.overridden ? ', changed for this game' : ''}. Change`} onPress={onPrice} hitSlop={4} style={({ pressed }) => [s.price, g.overridden && s.priceOwn, pressed && { borderColor: color.sky }]}>
              <H header={false} size={16} tone={g.overridden ? 'skyLight' : 'text3'} maxFontSizeMultiplier={1.1}>{formatMoney(g.cost)}</H>
              <Icon name="pencil" size={13} tint={g.overridden ? color.skyLight : color.muted} />
            </Pressable>
          </View>
        </>
      )}
    </Row>
  )
}

function DatesSheet({ weeks, data, onChange, onClose }: { weeks: Week[]; data: AdminMoneyData; onChange: (range: FeeRangeInput) => void; onClose: () => void }) {
  const [end, setEnd] = useState<'from' | 'to' | null>(null)
  const today = leagueNow()
  const custom = data.range.preset === 'custom'
  // All time has no dates of its own, so it starts from the oldest game.
  const oldest = data.games[data.games.length - 1]
  const dates = { from: data.range.from || (oldest ? isoDate(parseWeekDate(oldest.date)) : isoDate(today)), to: data.range.to || isoDate(today) }
  const written = (iso: string) => formatWeekDate(fromIsoDate(iso))

  /** A day past the other end brings that end with it, so the day picked is always kept. */
  function pick(which: 'from' | 'to', day: string) {
    const next = { ...dates, [which]: day }
    if (next.from > next.to) next[which === 'from' ? 'to' : 'from'] = day
    onChange({ preset: 'custom', ...next })
  }

  function open(which: 'from' | 'to') {
    setEnd(end === which ? null : which)
    if (!custom) onChange({ preset: 'custom', ...dates })
  }

  return (
    <Sheet title="Show fees from" onClose={onClose}>
      <Panel>
        {presetSummaries(weeks, today).map((p, i) => {
          const on = p.preset === data.range.preset
          return (
            <Pressable key={p.preset} accessibilityRole="radio" accessibilityState={{ checked: on }} accessibilityLabel={`${p.label}, ${plural(p.games, 'game')}`} onPress={() => { onChange({ preset: p.preset }); onClose() }} style={({ pressed }) => [s.option, i > 0 && s.line, on && { backgroundColor: alpha(color.sky, 8) }, pressed && { opacity: 0.7 }]}>
              <Ring on={on} />
              <T weight={on ? 'heading' : 'bodyMedium'} size={16} tone={on ? 'text' : 'text3'} style={{ flex: 1 }}>{p.label}</T>
              <View style={{ alignItems: 'flex-end', gap: 2 }}>
                <Label size={10} track={0.04} tone={on ? 'skyLight' : 'muted'}>{plural(p.games, 'game')}</Label>
                {p.games > 0 && <Label size={10} track={0.02} weight="monoRegular">{p.span}</Label>}
              </View>
            </Pressable>
          )
        })}
        <View style={[s.line, { padding: 14, gap: 13, backgroundColor: color.surface2 }]}>
          <Row gap={12}><Ring on={custom} /><T weight={custom ? 'heading' : 'bodyMedium'} size={16} tone={custom ? 'text' : 'text3'}>Your own dates</T></Row>
          <Row gap={10}>
            {(['from', 'to'] as const).map((which) => (
              <View key={which} style={{ flex: 1, gap: 6 }}>
                <Label size={10} tone="faint">{which === 'from' ? 'From' : 'To'}</Label>
                <Pressable accessibilityRole="button" accessibilityLabel={`${which === 'from' ? 'From' : 'To'} ${longWeekDate(written(dates[which]))}. Change`} accessibilityState={{ expanded: end === which }} onPress={() => open(which)} style={[s.date, end === which && { borderColor: color.sky }]}>
                  <T size={15} tone="text3" numberOfLines={1} adjustsFontSizeToFit style={{ flex: 1 }}>{longWeekDate(written(dates[which]))}</T>
                  <Icon name="calendar" size={16} tint={color.muted} />
                </Pressable>
              </View>
            ))}
          </Row>
        </View>
      </Panel>
      {end && <Calendar key={end} value={written(dates[end])} onPick={(date) => pick(end, isoDate(parseWeekDate(date)))} />}
      {custom && <Button title={data.totals.playedGames ? `Show ${plural(data.totals.playedGames, 'game')}` : 'No games on these dates'} disabled={!data.totals.playedGames} onPress={onClose} />}
    </Sheet>
  )
}

const Ring = ({ on }: { on: boolean }) => <View style={[s.ring, on && { borderColor: color.sky }]}>{on && <View style={s.dot} />}</View>

/** The message before it goes to the group chat. */
function ShareSheet({ text, onClose }: { text: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false)
  const { height } = useWindowDimensions()
  return (
    <Sheet title="Share breakdown" meta="What the group chat will see." onClose={onClose}>
      {/* A long list scrolls in its own box, so Copy and Share stay in sight. */}
      <ScrollView nestedScrollEnabled style={[s.message, { maxHeight: height * 0.45 }]} contentContainerStyle={{ padding: 16 }}><T weight="monoRegular" size={13} style={{ lineHeight: 20 }}>{text}</T></ScrollView>
      <Row>
        <Button kind="outline" title={copied ? 'Copied' : 'Copy'} onPress={() => Clipboard.setStringAsync(text).then(() => setCopied(true), () => {})} style={{ flex: 1 }} />
        <ShareButton kind="primary" small={false} onPress={() => send(text)} style={{ flex: 1.6 }} />
      </Row>
    </Sheet>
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
  dates: { minHeight: 52, flexDirection: 'row', alignItems: 'center', gap: 11, paddingHorizontal: 14, paddingVertical: 8, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface },
  datesText: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10 },
  rule: { height: 1, marginTop: 16, marginBottom: 13, backgroundColor: color.borderSoft },
  bar: { borderRadius: 4, overflow: 'hidden', backgroundColor: color.borderSoft },
  usual: { minWidth: 88, height: 40, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingHorizontal: 11, borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.control, backgroundColor: color.surface2 },
  square: { alignItems: 'center', gap: 4, paddingHorizontal: 16, paddingVertical: 24 },
  line: { borderTopWidth: 1, borderColor: color.border },
  person: { flex: 1, minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingLeft: 16, paddingVertical: 8 },
  tickTarget: { width: 56, alignSelf: 'stretch', alignItems: 'center', justifyContent: 'center' },
  tick: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
  inside: { paddingHorizontal: 16, paddingBottom: 14, borderTopWidth: 1, borderColor: color.borderSoft },
  entry: { minHeight: 46, flexDirection: 'row', alignItems: 'center', gap: 12, marginHorizontal: -8, marginBottom: 3, paddingLeft: 8, paddingRight: 6, borderRadius: radius.control },
  markAll: { minHeight: 44, marginTop: 7, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, borderWidth: 1, borderColor: alpha(color.lime, 40), borderRadius: radius.control, backgroundColor: alpha(color.lime, 10) },
  paidBadge: { paddingHorizontal: 8, paddingVertical: 4, borderWidth: 1, borderColor: alpha(color.lime, 30), borderRadius: radius.badge, backgroundColor: alpha(color.lime, 7) },
  gamesHead: { minHeight: 38, paddingHorizontal: 16, borderBottomWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2 },
  game: { minHeight: 66, paddingHorizontal: 16, paddingVertical: 8 },
  paidCol: { width: 70 },
  priceCol: { width: 86, alignItems: 'flex-end', textAlign: 'right' },
  price: { height: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderActive, borderRadius: radius.control },
  priceOwn: { borderStyle: 'solid', borderColor: alpha(color.sky, 50), backgroundColor: alpha(color.sky, 10) },
  option: { minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  ring: { width: 20, height: 20, borderRadius: 10, borderWidth: 1.5, borderColor: color.ghost, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 10, height: 10, borderRadius: 5, backgroundColor: color.sky },
  date: { height: 46, flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface },
  message: { flexGrow: 0, borderWidth: 1, borderColor: color.border, borderRadius: radius.tile, backgroundColor: color.surface2 },
})
