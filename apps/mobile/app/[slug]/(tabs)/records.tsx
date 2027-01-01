// All-time records, one group at a time (components/RecordsSection.tsx on the website).
import { computeRecords } from '@/lib/records'
import type { LeagueRecord } from '@/lib/types'
import { router } from 'expo-router'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, cardShadow, Chips, color, H, Icon, Label, ListRow, Num, Panel, radius, Row, ShareButton, T } from '~/ui'
import { Glow } from '~/ui/Glow'
import { HonoursTabs } from '~/ui/HonoursTabs'
import { LeaguePage, type LeagueView } from '~/ui/LeaguePage'
import { matchPath } from '~/ui/MatchCard'
import { leagueUrl, send } from '~/ui/share'
import { SignInPrompt } from '~/ui/SignInPrompt'
import { Badge, SplitBar } from '~/ui/Widget'

const GROUPS = [
  { value: 'career', label: 'Career' },
  { value: 'streaks', label: 'Streaks' },
  { value: 'cabinet', label: 'Cabinet' },
  { value: 'duos', label: 'Duos' },
  { value: 'milestones', label: 'Milestones' },
  { value: 'matches', label: 'Matches' },
] as const
type GroupId = (typeof GROUPS)[number]['value']

const BADGES = { tied: 'Tied', live: 'Live', iron_man: 'Iron man' }
const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

export default function Records() {
  return (
    <LeaguePage title="Records" tabs={<HonoursTabs value="records" />}>
      {(view) => (view.tier === 'public' ? <SignInPrompt tab="Records" signedIn={view.isAuthenticated} /> : <Body view={view} />)}
    </LeaguePage>
  )
}

function Body({ view: { weeks, league, share } }: { view: LeagueView }) {
  const [group, setGroup] = useState<GroupId>('career')
  const data = computeRecords(weeks)
  if (data.totalGames === 0) return <T tone="muted" center style={{ paddingVertical: 48 }}>Records start with your first game.</T>

  const shareRecord = (r: LeagueRecord) => send(`🏆 ${league.name} records\n\n${r.label} · ${r.holderLabel}, ${r.value}\n\n${leagueUrl(league.slug, share.leagueToken)}`)
  const { teamAB, biggestWin, milestones, rivalry, titles } = data

  return (
    <>
      <Chips options={[...GROUPS]} value={group} onChange={setGroup} />

      {group === 'career' && <RecordList records={data.career} onShare={shareRecord} />}
      {group === 'streaks' && <RecordList records={data.streaks} more={data.waitForWin} onShare={shareRecord} />}

      {group === 'cabinet' && (
        <Panel title="Titles" right={`${count(data.quartersPlayed, 'quarter')} played`}>
          {titles.length === 0 && <T tone="muted" center style={{ padding: 20 }}>The first champion is crowned when a quarter finishes.</T>}
          {titles.map((t, i) => (
            <ListRow key={t.key} line={i > 0} minHeight={64} title={t.name} sub={<Label numberOfLines={2}>{t.quarters}</Label>}
              right={<Row gap={9}><Icon name="trophy" size={20} tint={t.shared ? color.faint : color.lime} /><Num size={23} tone={t.shared ? 'muted' : 'lime'}>{t.count}</Num></Row>} />
          ))}
        </Panel>
      )}

      {group === 'duos' && (
        <>
          <RecordList records={data.duos} onShare={shareRecord} />
          {rivalry && (
            <Panel title="Biggest rivalry" right={`${rivalry.games} games`}>
              <Versus left={rivalry.leader} right={rivalry.trailer} draws={rivalry.draws} />
            </Panel>
          )}
        </>
      )}

      {group === 'milestones' && (
        <>
          <Panel title="Games played">
            {milestones.map(({ threshold, players }, i) => (
              <ListRow key={threshold} line={i > 0} minHeight={64} title={`${threshold} games`} sub={players ? `${count(players, 'player')} there` : 'Nobody yet'}
                left={<View style={[s.circle, players === 0 && { borderStyle: 'dashed', borderColor: color.borderStrong }]}><Num size={15} tone={players ? 'skyLight' : 'ghost'} maxFontSizeMultiplier={1}>{threshold}</Num></View>} />
            ))}
          </Panel>
          {data.nextMilestone && <Panel><RecordRow record={data.nextMilestone} first /></Panel>}
        </>
      )}

      {group === 'matches' && (
        <>
          {biggestWin && (
            <Panel>
              <ListRow line={false} minHeight={72} onPress={() => router.navigate(matchPath(league.slug, biggestWin))} title={<><Label>Biggest win</Label><H header={false}>{`${biggestWin.date.replace(/^0/, '')}, week ${biggestWin.week}`}</H></>}
                right={<Num size={23} tone="lime">{`+${biggestWin.margin}`}</Num>} />
            </Panel>
          )}
          <Panel title="Team A v Team B" right={count(data.totalGames, 'game')}>
            <Versus left={{ name: 'Team A', wins: teamAB.teamA }} right={{ name: 'Team B', wins: teamAB.teamB }} draws={teamAB.draws} />
          </Panel>
        </>
      )}
    </>
  )
}

function Versus({ left, right, draws }: { left: { name: string; wins: number }; right: { name: string; wins: number }; draws: number }) {
  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Row style={{ alignItems: 'flex-end' }}>
        <View style={{ flex: 1, gap: 4 }}><Num size={27} tone="skyLight">{left.wins}</Num><Label tone="skyLight" numberOfLines={1}>{left.name}</Label></View>
        <View style={{ alignItems: 'center', gap: 4 }}><Num size={18} tone="muted">{draws}</Num><Label>Drawn</Label></View>
        <View style={{ flex: 1, gap: 4, alignItems: 'flex-end' }}><Num size={27} tone="violetLight">{right.wins}</Num><Label tone="violetLight" numberOfLines={1}>{right.name}</Label></View>
      </Row>
      <SplitBar parts={[{ value: left.wins, tint: color.sky }, { value: draws, tint: color.draw }, { value: right.wins, tint: color.violet }]} />
    </View>
  )
}

/** '3 ahead of Callum Shaw', when one person holds it and the two can be compared. */
function lead({ holders, top }: LeagueRecord): string | null {
  if (holders.length !== 1 || top.length < 2) return null
  const [first, second] = top.map((e) => Number(e.value))
  const by = first - second
  return Number.isInteger(first) && Number.isInteger(second) && by > 0 ? `${by} ahead of ${top[1].name}` : null
}

/** The first record with a holder leads in a card of its own. */
function RecordList({ records, more, onShare }: { records: LeagueRecord[]; more?: LeagueRecord | null; onShare: (record: LeagueRecord) => void }) {
  const [open, setOpen] = useState<string | null>(null)
  const hero = records.find((r) => r.top.length > 0)
  const rest = [...records.filter((r) => r !== hero), ...(more ? [more] : [])]
  const toggle = (r: LeagueRecord) => () => setOpen(open === r.key ? null : r.key)
  return (
    <>
      {hero && (
        <View style={s.hero}>
          <Glow spots={[{ tint: color.lime, opacity: 0.1, x: '12%', y: '0%', r: '50%' }, { tint: color.sky, opacity: 0.1, x: '90%', y: '0%', r: '50%' }]} />
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: open === hero.key }} accessibilityHint="Shows the top five" onPress={toggle(hero)} style={{ padding: 16 }}>
            <Row style={{ alignItems: 'flex-end' }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Label size={11} tone="lime">{hero.label}</Label>
                <H size={26} numberOfLines={2}>{hero.holderLabel}</H>
                <T tone="muted">{lead(hero) ?? hero.note}</T>
                <ShareButton style={{ alignSelf: 'flex-start', marginTop: 12 }} onPress={() => onShare(hero)} />
              </View>
              <Num size={hero.value.length > 3 ? 48 : 68} tone="lime" maxFontSizeMultiplier={1} style={{ lineHeight: 72 }}>{hero.value}</Num>
            </Row>
          </Pressable>
          {open === hero.key && <TopFive record={hero} />}
        </View>
      )}
      {rest.length > 0 && (
        <Panel>{rest.map((r, i) => <RecordRow key={r.key} record={r} first={i === 0} open={open === r.key} onToggle={r.top.length > 0 ? toggle(r) : undefined} />)}</Panel>
      )}
    </>
  )
}

function RecordRow({ record, first, open, onToggle }: { record: LeagueRecord; first?: boolean; open?: boolean; onToggle?: () => void }) {
  const held = record.holders.length > 0
  const body = (
    <>
      <View style={{ flex: 1, gap: 4 }}>
        <Label>{record.label}</Label>
        <Row>
          <H header={false} tone={held ? 'text' : 'muted'} numberOfLines={1} style={{ flexShrink: 1 }}>{record.holderLabel}</H>
          {record.badge && <Badge size={9} kind={record.badge === 'live' ? 'sky' : 'plain'}>{BADGES[record.badge]}</Badge>}
        </Row>
      </View>
      <Num size={23} tone={held ? 'text' : 'muted'}>{record.value}</Num>
    </>
  )
  const look = [s.row, !first && { borderTopWidth: 1, borderColor: color.borderSoft }]
  if (!onToggle) return <View style={look}>{body}</View>
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={({ pressed }) => [look, (open || pressed) && { backgroundColor: color.surface2 }]}>{body}</Pressable>
      {open && <TopFive record={record} note />}
    </>
  )
}

function TopFive({ record, note }: { record: LeagueRecord; note?: boolean }) {
  return (
    <View style={s.top}>
      <Row style={{ justifyContent: 'space-between', paddingBottom: 6 }}>
        <Label tone="faint" numberOfLines={1} style={{ flexShrink: 1 }}>{note && record.note ? record.note : `Top ${record.top.length}`}</Label>
        <Label tone="faint">{record.unit}</Label>
      </Row>
      {record.top.map((e, i) => (
        <Row key={`${e.name}-${i}`} style={{ minHeight: 34 }}>
          <T weight="mono" size={12} tone={i ? 'ghost' : 'sky'} style={{ width: 20 }}>{i + 1}</T>
          <T weight={i ? 'bodyMedium' : 'bold'} size={15} tone={i ? 'text3' : 'text'} numberOfLines={1} style={{ flex: 1 }}>{e.name}</T>
          {e.sub ? <Label tone="faint">{e.sub}</Label> : null}
          <Num size={15} tone={i ? 'text' : 'sky'} style={{ minWidth: 42, textAlign: 'right' }}>{e.value}</Num>
        </Row>
      ))}
      {record.foot ? <T size={13} tone="muted" style={{ marginTop: 8 }}>{record.foot}</T> : null}
    </View>
  )
}

const s = StyleSheet.create({
  hero: { borderWidth: 1, borderColor: alpha(color.lime, 40), borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 64, paddingHorizontal: 16, paddingVertical: 8 },
  top: { paddingHorizontal: 16, paddingTop: 12, paddingBottom: 14, borderTopWidth: 1, borderColor: color.borderSoft, backgroundColor: color.surface2 },
  circle: { width: 42, height: 42, borderRadius: 21, borderWidth: 1, borderColor: color.sky, alignItems: 'center', justifyContent: 'center' },
})
