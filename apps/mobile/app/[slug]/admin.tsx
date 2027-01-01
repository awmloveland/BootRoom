// Money: who owes what, and the fee per game (components/admin/*).
import type { AppLeagueMoney } from '@/lib/appTypes'
import {
  buildShareText, computeFees, CUSTOM_RANGE_LABEL, type FeeRangeInput, formatMoney, isChargeable, isoDate, longWeekDate, presetSummaries, weeksSinceCreation,
} from '@/lib/fees'
import type { AdminMoneyData, FeeEntry, PlayerBalance, WeekFeeRow } from '@/lib/types'
import { leagueNow, parseWeekDate } from '@/lib/utils'
import { useLocalSearchParams } from 'expo-router'
import { useRef, useState } from 'react'
import { Alert, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { api } from '~/lib/api'
import { useApi } from '~/lib/useApi'
import { alpha, Button, color, font, Icon, Label, Pending, radius, Row, Sheet, T } from '~/ui'
import { Select } from '~/ui/controls'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { send } from '~/ui/share'
import { Divider, Widget } from '~/ui/Widget'

export default function Money() {
  return <LeagueScreen title="Admin">{(view) => (view.isAdmin ? <Body {...view} /> : <T tone="muted" center>Admins only.</T>)}</LeagueScreen>
}

/** Changes made here that the server copy does not show yet. A null fee means "use the default". */
interface Edits { payments: Record<string, boolean>; fees: Record<string, number | null>; defaultFee?: number }
const NO_EDITS: Edits = { payments: {}, fees: {} }

function Body({ league, weeks }: LeagueView) {
  const { slug } = useLocalSearchParams<{ slug: string }>()
  const money = useApi<AppLeagueMoney>(`/api/app/league/${slug}/money`)
  const [edits, setEdits] = useState(NO_EDITS)
  const [range, setRange] = useState<FeeRangeInput>({ preset: '30' })
  const [openDebtor, setOpenDebtor] = useState<string | null>(null)
  const [openSettled, setOpenSettled] = useState<string | null>(null)
  const [sharing, setSharing] = useState(false)
  const queue = useRef(Promise.resolve())
  const pending = useRef(0)

  if (!money.data) return <Pending error={money.error} onRetry={money.refresh} />

  const fees = Object.fromEntries(Object.entries({ ...money.data.fees, ...edits.fees }).filter((f): f is [string, number] => f[1] !== null))
  const ours = weeksSinceCreation(weeks, league.created_at).filter((w) => w.id && (isChargeable(w.status) || w.status === 'cancelled'))
  const today = leagueNow()
  const data = computeFees(ours, fees, { ...money.data.payments, ...edits.payments }, edits.defaultFee ?? money.data.defaultFee, range, today)
  const text = buildShareText(data, league.name)

  /** Shows `change` at once, then saves. Saves run in order; a failed one is undone by reading the server again. */
  function save(change: (e: Edits) => Edits, path: string, method: string, body?: unknown) {
    setEdits(change)
    pending.current++
    queue.current = queue.current.then(async () => {
      const ok = await api(`/api/league/${league.id}${path}`, method, body).then(() => true, () => false)
      if (!ok) Alert.alert('Could not save that change. Try again.')
      pending.current--
      if (pending.current > 0) return
      await money.reload()
      if (pending.current === 0) setEdits(NO_EDITS)
    })
  }

  const markPaid = (entries: FeeEntry[], paid: boolean) => (e: Edits): Edits =>
    ({ ...e, payments: { ...e.payments, ...Object.fromEntries(entries.map((x) => [x.key, paid])) } })

  const toggle = (e: FeeEntry) => save(markPaid([e], !e.paid), `/weeks/${e.weekId}/payments`, 'PUT', { payer: e.payer, paid: !e.paid })

  function settle(p: PlayerBalance) {
    const unpaid = p.entries.filter((e) => !e.paid)
    setOpenDebtor(null)
    save(markPaid(unpaid, true), '/payments/settle', 'POST', { player: p.name, weekIds: [...new Set(unpaid.map((e) => e.weekId))] })
  }

  const changeCost = (weekId: string, fee: number | null) =>
    save((e) => ({ ...e, fees: { ...e.fees, [weekId]: fee } }), `/weeks/${weekId}/fee`, fee === null ? 'DELETE' : 'PUT', fee === null ? undefined : { fee })

  return (
    <>
      <RangeControl data={data} presets={presetSummaries(ours, today)} dates={ours.map((w) => w.date)}
        onChange={(next) => { setRange(next); setOpenDebtor(null); setOpenSettled(null) }} />
      <Outstanding data={data} onShare={() => setSharing(true)} onDefaultFee={(fee) => save((e) => ({ ...e, defaultFee: fee }), '/fees', 'PATCH', { defaultFee: fee })} />

      <Group title="Who owes" meta={data.debtors.length ? `${plural(data.debtors.length, 'player')} · ${formatMoney(data.totals.owed)}` : 'Nothing outstanding'}
        note="Guests are owed through the player who brought them. Tap a player to tick off individual games.">
        {data.debtors.length === 0 && (
          <View style={{ alignItems: 'center', gap: 5, paddingHorizontal: 14, paddingVertical: 22 }}>
            <T weight="heading" size={14} tone="lime">All square</T>
            <Label weight="monoRegular" track={0.12}>Nobody owes anything in this range</Label>
          </View>
        )}
        {data.debtors.map((p, i) => (
          <Debtor key={p.name} player={p} first={i === 0} open={openDebtor === p.name}
            onOpen={() => setOpenDebtor(openDebtor === p.name ? null : p.name)} onToggle={toggle} onSettle={() => settle(p)} />
        ))}
      </Group>

      {data.settled.length > 0 && (
        <Group title="Settled" meta={plural(data.settled.length, 'player')}>
          {data.settled.map((p, i) => {
            const open = openSettled === p.name
            return (
              <View key={p.name} style={i > 0 && s.rule}>
                <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={() => setOpenSettled(open ? null : p.name)} style={[s.row, open && s.rowOpen]}>
                  <T weight="medium" size={13} tone="muted" numberOfLines={1} style={{ flex: 1 }}>{p.name}</T>
                  <Label weight="monoRegular" track={0.1} tone="ghost">{plural(p.games, 'game')}</Label>
                  <View style={s.paid}><Label size={8} track={0.14} tone="lime">Paid</Label></View>
                  <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.ghost} />
                </Pressable>
                {open && (
                  <View style={s.detail}>
                    {p.entries.map((e) => <Entry key={e.key} entry={e} muted onPress={() => toggle(e)} />)}
                    <T size={11} tone="faint" style={{ marginTop: 8 }}>Untick a game to move it back to owed.</T>
                  </View>
                )}
              </View>
            )
          })}
        </Group>
      )}

      <Group title="Games" meta={gamesMeta(data.games)}
        note="Games use the league default unless overridden. Overridden games show in sky; set a game back to the default by clearing the field.">
        <Row gap={10} style={s.columns}>
          <Label size={8.5} track={0.16} tone="ghost" style={{ flex: 1 }}>Game</Label>
          <Label size={8.5} track={0.16} tone="ghost" style={{ width: 72 }}>Paid</Label>
          <Label size={8.5} track={0.16} tone="ghost" style={{ width: 84, textAlign: 'right' }}>Per player</Label>
        </Row>
        {data.games.length === 0 && <T size={12} tone="faint" center style={{ padding: 16 }}>No games in this range.</T>}
        {data.games.map((g, i) => <Game key={g.weekId} game={g} first={i === 0} onCost={(fee) => changeCost(g.weekId, fee)} />)}
      </Group>

      <Sheet visible={sharing} title="Share breakdown" meta="Paste into the group chat" onClose={() => setSharing(false)}
        footer={<Button title="Share" icon={<Icon name="share" size={14} tint={color.skyInk} />} onPress={() => send(text)} />}>
        <View style={s.preview}><T weight="monoRegular" size={11.5} tone="text2" style={{ lineHeight: 18 }}>{text}</T></View>
      </Sheet>
    </>
  )
}

const plural = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

/** A typed amount in pounds, or null if it is not one. */
function readAmount(text: string): number | null {
  const n = Number(text.trim().replace(',', '.'))
  return text.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : null
}

// ── Range ────────────────────────────────────────────────────────────────────

const Ring = ({ on }: { on: boolean }) => <View style={[s.ring, on && { borderColor: color.sky }]}>{on && <View style={s.ringDot} />}</View>

/** Four presets, or any two of the league's game dates. */
function RangeControl({ data, presets, dates, onChange }: {
  data: AdminMoneyData; presets: ReturnType<typeof presetSummaries>; dates: string[]; onChange: (range: FeeRangeInput) => void
}) {
  const [open, setOpen] = useState(false)
  const { range } = data
  const custom = range.preset === 'custom'
  const iso = (date: string) => isoDate(parseWeekDate(date))
  const options = [...new Set(dates)].map((d) => ({ value: iso(d), label: longWeekDate(d) })).sort((a, b) => b.value.localeCompare(a.value))
  const shown = data.games.map((g) => iso(g.date))
  const to = custom ? range.to : shown[0] ?? options[0]?.value ?? ''
  const from = custom ? range.from : shown[shown.length - 1] ?? options[options.length - 1]?.value ?? ''
  const setCustom = (a: string, b: string) => { if (a && b) onChange({ preset: 'custom', from: a, to: b }) }

  return (
    <View style={[s.card, open && { borderColor: color.sky }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={`Date range: ${range.label}`} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={s.range}>
        <Icon name="calendar" size={15} tint={color.sky} />
        <View style={s.rangeText}>
          <T weight="heading" size={14} tone="text" style={{ letterSpacing: -0.14 }}>{range.label}</T>
          <Label weight="monoRegular" size={9.5} track={0.12}>{data.span}</Label>
        </View>
        <Label track={0.14} tone="muted">{plural(data.totals.playedGames, 'game')}</Label>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.faint} />
      </Pressable>
      {open && (
        <>
          <View accessibilityRole="radiogroup" style={{ padding: 6, borderTopWidth: 1, borderColor: color.borderSoft }}>
            {presets.map((p) => {
              const on = p.preset === range.preset
              return (
                <Pressable key={p.preset} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => { onChange({ preset: p.preset }); setOpen(false) }}
                  style={[s.preset, on && { backgroundColor: alpha(color.sky, 8) }]}>
                  <Ring on={on} />
                  <T weight={on ? 'heading' : 'headingMedium'} size={13.5} tone={on ? 'text' : 'muted'} style={{ flex: 1 }}>{p.label}</T>
                  <T weight="monoRegular" size={9} tone="faint">{p.span}</T>
                  <Label track={0.1} tone={on ? 'skyLight' : 'ghost'} style={{ minWidth: 52, textAlign: 'right' }}>{plural(p.games, 'game')}</Label>
                </Pressable>
              )
            })}
          </View>
          {options.length > 0 && (
            <View style={s.custom}>
              <Pressable accessibilityRole="radio" accessibilityState={{ checked: custom }} onPress={() => setCustom(from, to)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                <Ring on={custom} />
                <T weight={custom ? 'heading' : 'headingMedium'} size={13.5} tone={custom ? 'text' : 'muted'}>{CUSTOM_RANGE_LABEL}</T>
              </Pressable>
              <Row style={{ paddingLeft: 28 }}>
                <View style={{ flex: 1 }}><Select label="From" value={from} options={options} onChange={(v) => setCustom(v, to)} /></View>
                <Label track={0.14} tone="ghost">to</Label>
                <View style={{ flex: 1 }}><Select label="To" value={to} options={options} onChange={(v) => setCustom(from, v)} /></View>
              </Row>
            </View>
          )}
        </>
      )}
    </View>
  )
}

// ── Outstanding ──────────────────────────────────────────────────────────────

function Outstanding({ data, onShare, onDefaultFee }: { data: AdminMoneyData; onShare: () => void; onDefaultFee: (fee: number) => void }) {
  const { owed, collected, expected, playedGames } = data.totals
  const stat = (label: string, value: React.ReactNode) => (
    <View style={{ flexGrow: 1, flexShrink: 1, gap: 5 }}><Label size={8} track={0.16} tone="ghost">{label}</Label>{value}</View>
  )
  return (
    <Widget title="Outstanding" right={<Label size={8.5} track={0.14} tone="ghost">{data.span}</Label>} bodyStyle={{ gap: 13 }}>
      <Row gap={12} style={{ justifyContent: 'space-between', flexWrap: 'wrap' }}>
        <View style={{ gap: 6 }}>
          <T weight="heading" size={40} tone={owed > 0 ? 'red' : 'lime'} maxFontSizeMultiplier={1.3} style={{ letterSpacing: -1.6, lineHeight: 46 }}>{formatMoney(owed)}</T>
          <Label weight="monoRegular" size={9.5} track={0.12}>{data.debtors.length ? `Owed by ${plural(data.debtors.length, 'player')}` : 'Everyone is square'}</Label>
        </View>
        <Button small title="Share breakdown" icon={<Icon name="share" size={13} tint={color.skyInk} stroke={2.2} />} onPress={onShare} />
      </Row>
      <Divider />
      <Row gap={10} style={{ alignItems: 'flex-start' }}>
        {stat('Games', <T weight="heading" size={18} tone="text">{playedGames}</T>)}
        {stat('Collected', <T weight="heading" size={18} tone="lime">{formatMoney(collected)}<T weight="headingMedium" size={11} tone="faint">{` of ${formatMoney(expected)}`}</T></T>)}
        {stat('Per player', <DefaultFee key={data.defaultFee} fee={data.defaultFee} onChange={onDefaultFee} />)}
      </Row>
      <View style={s.bar}><View style={{ width: `${expected > 0 ? (collected / expected) * 100 : 0}%`, backgroundColor: color.lime }} /></View>
    </Widget>
  )
}

/** What each player pays per game unless a game says otherwise. Saves on leaving the field. */
function DefaultFee({ fee, onChange }: { fee: number; onChange: (fee: number) => void }) {
  const [text, setText] = useState(String(fee))
  const input = useRef<React.ComponentRef<typeof TextInput>>(null)
  return (
    <Pressable accessible={false} onPress={() => input.current?.focus()} style={s.fee}>
      <T weight="mono" size={13} tone="faint">£</T>
      <TextInput ref={input} accessibilityLabel="Cost per player per game" value={text} onChangeText={setText} keyboardType="decimal-pad" returnKeyType="done" selectTextOnFocus
        keyboardAppearance="dark" maxFontSizeMultiplier={1.3} style={s.feeText}
        onEndEditing={() => {
          const next = readAmount(text)
          if (next === null) setText(String(fee))
          else if (next !== fee) onChange(next)
        }} />
      <Icon name="pencil" size={11} tint={color.faint} stroke={2.2} />
    </Pressable>
  )
}

// ── Lists ────────────────────────────────────────────────────────────────────

function Group({ title, meta, note, children }: { title: string; meta: string; note?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 9, marginTop: 10 }}>
      <Row gap={12} style={{ justifyContent: 'space-between', alignItems: 'baseline', paddingHorizontal: 4 }}>
        <T accessibilityRole="header" weight="heading" size={17} tone="text" style={{ letterSpacing: -0.34 }}>{title}</T>
        <Label track={0.18} style={{ flexShrink: 1, textAlign: 'right' }}>{meta}</Label>
      </Row>
      <View style={s.card}>{children}</View>
      {note ? <T size={11} tone="faint" style={{ marginHorizontal: 4, lineHeight: 16 }}>{note}</T> : null}
    </View>
  )
}

function Entry({ entry, muted, onPress }: { entry: FeeEntry; muted?: boolean; onPress: () => void }) {
  const { paid } = entry
  const date = longWeekDate(entry.date) + (entry.guest ? '  +1' : '')
  return (
    <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: paid }} accessibilityLabel={`${date}${entry.guest ? ' guest' : ''}, ${formatMoney(entry.cost)}`}
      onPress={onPress} style={({ pressed }) => [s.entry, !paid && { backgroundColor: alpha(color.red, 6) }, pressed && { backgroundColor: color.surface3 }]}>
      <T weight={paid || muted ? 'bodyMedium' : 'bold'} size={13} tone={paid || muted ? 'muted' : 'text'} numberOfLines={1} style={{ flex: 1 }}>{date}</T>
      <Label weight="monoRegular" track={0.08} tone="ghost">{`Week ${entry.week}`}</Label>
      <T weight="mono" size={12} tone={paid ? 'faint' : 'red'} style={{ minWidth: 40, textAlign: 'right' }}>{formatMoney(entry.cost)}</T>
      <View style={[s.tick, paid && { borderColor: color.lime, backgroundColor: color.lime }]}>{paid && <Icon name="check" size={13} tint={color.skyInk} stroke={3} />}</View>
    </Pressable>
  )
}

function debtorNote(p: PlayerBalance): string {
  const unpaid = p.entries.filter((e) => !e.paid)
  const games = unpaid.filter((e) => !e.guest).length
  const guests = unpaid.length - games
  return `${games} of ${plural(p.games, 'game')} unpaid${guests > 0 ? ` · ${plural(guests, 'guest')}` : ''}`
}

function Debtor({ player: p, first, open, onOpen, onToggle, onSettle }:
  { player: PlayerBalance; first: boolean; open: boolean; onOpen: () => void; onToggle: (entry: FeeEntry) => void; onSettle: () => void }) {
  return (
    <View style={!first && s.rule}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onOpen} style={[s.row, { paddingVertical: 12 }, open && s.rowOpen]}>
        <View style={{ flex: 1, gap: 4 }}>
          <Row gap={7}>
            <T weight="heading" size={14} tone="text" numberOfLines={1} style={{ flexShrink: 1, letterSpacing: -0.14 }}>{p.name}</T>
            {p.guests > 0 && <View style={s.guests}><T weight="mono" size={8} tone="muted" style={{ letterSpacing: 1.1 }}>{p.guests > 1 ? `+1 × ${p.guests}` : '+1'}</T></View>}
          </Row>
          <Label weight="monoRegular" track={0.1}>{debtorNote(p)}</Label>
        </View>
        <T weight="heading" size={22} tone="red" maxFontSizeMultiplier={1.3} style={{ letterSpacing: -0.66 }}>{formatMoney(p.owed)}</T>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.faint} />
      </Pressable>
      {open && (
        <View style={s.detail}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 4, paddingVertical: 6 }}>
            <Label size={8.5} track={0.16} tone="ghost">Games in range</Label>
            <Label size={8.5} track={0.16} tone="ghost">Paid</Label>
          </Row>
          {p.entries.map((e) => <Entry key={e.key} entry={e} onPress={() => onToggle(e)} />)}
          <Row gap={10} style={{ marginTop: 8, paddingHorizontal: 4, justifyContent: 'space-between' }}>
            <T size={11} tone="faint" style={{ flexShrink: 1 }}>{`${plural(p.entries.filter((e) => !e.paid).length, 'game')} outstanding · ${formatMoney(p.owed)}`}</T>
            <Pressable accessibilityRole="button" onPress={onSettle} hitSlop={8} style={({ pressed }) => [s.settle, pressed && { backgroundColor: alpha(color.lime, 20) }]}>
              <Icon name="check-check" size={12} tint={color.lime} stroke={2.5} />
              <Label track={0.12} tone="lime">Mark all paid</Label>
            </Pressable>
          </Row>
        </View>
      )}
    </View>
  )
}

function gamesMeta(games: WeekFeeRow[]): string {
  const played = games.filter((g) => isChargeable(g.status)).length
  return `${played} played${games.length > played ? ` · ${games.length - played} cancelled` : ''}`
}

function Game({ game: g, first, onCost }: { game: WeekFeeRow; first: boolean; onCost: (fee: number | null) => void }) {
  const played = isChargeable(g.status)
  const complete = g.payers > 0 && g.paid === g.payers
  const sub = !played ? `Week ${g.week} · cancelled`
    : `Week ${g.week} · ${plural(g.players, 'player')}${g.guests > 0 ? ` + ${plural(g.guests, 'guest')}` : ''}${g.status === 'dnf' ? ' · DNF' : ''}`
  return (
    <Row gap={10} style={[s.game, !first && s.rule, !played && { opacity: 0.55 }]}>
      <View style={{ flex: 1, gap: 3 }}>
        <T weight="heading" size={13} tone="text" style={{ letterSpacing: -0.13 }}>{longWeekDate(g.date)}</T>
        <Label weight="monoRegular" track={0.1}>{sub}</Label>
      </View>
      {played && (
        <>
          <View style={{ width: 72, gap: 5 }}>
            <T weight="mono" size={10} tone={complete ? 'lime' : g.paid === 0 ? 'red' : 'text'}>{`${g.paid} / ${g.payers}`}</T>
            <View style={[s.bar, { height: 4 }]}><View style={{ width: `${g.payers ? (g.paid / g.payers) * 100 : 0}%`, backgroundColor: complete ? color.lime : color.sky }} /></View>
          </View>
          <View style={{ width: 84, alignItems: 'flex-end' }}><Cost game={g} onChange={onCost} /></View>
        </>
      )}
    </Row>
  )
}

/** Dashed on the league default, sky when this game has its own price. Clearing it goes back to the default. */
function Cost({ game: g, onChange }: { game: WeekFeeRow; onChange: (fee: number | null) => void }) {
  const [text, setText] = useState<string | null>(null)

  if (text !== null) {
    return (
      <Row gap={3}>
        <T weight="mono" size={12} tone="text">£</T>
        <TextInput autoFocus accessibilityLabel={`Cost per player for week ${g.week}`} value={text} onChangeText={setText} keyboardType="decimal-pad" returnKeyType="done"
          keyboardAppearance="dark" maxFontSizeMultiplier={1.3} style={s.cost}
          onEndEditing={() => {
            const next = readAmount(text)
            if (text.trim() === '') { if (g.overridden) onChange(null) }
            else if (next !== null && (!g.overridden || next !== g.cost)) onChange(next)
            setText(null)
          }} />
      </Row>
    )
  }
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Cost per player for week ${g.week}: ${formatMoney(g.cost)}${g.overridden ? ', overridden' : ''}. Edit`}
      hitSlop={8} onPress={() => setText(g.overridden ? String(g.cost) : '')} style={[s.costChip, g.overridden && s.costOwn]}>
      <T weight="mono" size={12} tone={g.overridden ? 'skyLight' : 'muted'}>{formatMoney(g.cost)}</T>
      <Icon name="pencil" size={10} tint={g.overridden ? color.skyLight : color.muted} stroke={2.2} />
    </Pressable>
  )
}

const number = { fontFamily: font.mono, color: color.text, includeFontPadding: false, paddingVertical: 0 }

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  rule: { borderTopWidth: 1, borderColor: color.border },
  range: { minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 8 },
  rangeText: { flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'baseline', columnGap: 10 },
  ring: { width: 16, height: 16, borderRadius: 8, borderWidth: 1, borderColor: color.borderActive, alignItems: 'center', justifyContent: 'center' },
  ringDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: color.sky },
  preset: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 10, borderRadius: 8 },
  custom: { gap: 10, borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2, paddingHorizontal: 16, paddingVertical: 14 },
  bar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', backgroundColor: color.borderSoft },
  fee: { alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 32, borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 9 },
  feeText: { ...number, minWidth: 30, fontSize: 15 },
  row: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 10 },
  rowOpen: { backgroundColor: color.surface2 },
  detail: { gap: 2, borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 12 },
  entry: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 10, borderRadius: radius.control, paddingHorizontal: 4, paddingVertical: 6 },
  tick: { width: 22, height: 22, borderRadius: 6, borderWidth: 1, borderColor: color.borderStrong, alignItems: 'center', justifyContent: 'center' },
  guests: { borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, paddingHorizontal: 7, paddingVertical: 2 },
  paid: { borderWidth: 1, borderColor: alpha(color.lime, 30), borderRadius: radius.control, backgroundColor: alpha(color.lime, 7), paddingHorizontal: 7, paddingVertical: 3 },
  settle: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: alpha(color.lime, 40), borderRadius: radius.control, backgroundColor: alpha(color.lime, 10), paddingHorizontal: 12 },
  columns: { paddingHorizontal: 14, paddingVertical: 10, borderBottomWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2 },
  game: { paddingHorizontal: 14, paddingVertical: 10 },
  cost: { ...number, width: 56, height: 32, fontSize: 13, borderWidth: 1, borderColor: color.sky, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 6 },
  costChip: { minHeight: 30, flexDirection: 'row', alignItems: 'center', gap: 5, borderWidth: 1, borderStyle: 'dashed', borderColor: color.borderStrong, borderRadius: radius.control, paddingHorizontal: 8 },
  costOwn: { borderStyle: 'solid', borderColor: alpha(color.sky, 50), backgroundColor: alpha(color.sky, 10) },
  preview: { borderWidth: 1, borderColor: color.borderSoft, borderRadius: 8, backgroundColor: color.surface2, padding: 12 },
})
