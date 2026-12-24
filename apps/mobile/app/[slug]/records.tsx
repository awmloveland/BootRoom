// Mirrors components/RecordsSection.tsx.
import { computeRecords } from '@/lib/records'
import type { LeagueRecord } from '@/lib/types'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, Button, Chips, color, Icon, Label, radius, Row, type ScrollHandle, T } from '~/ui'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { SignInPrompt } from '~/ui/SignInPrompt'
import { Badge, SplitBar } from '~/ui/Widget'

const GROUPS = {
  career: { pill: 'Career', title: 'Career records' },
  streaks: { pill: 'Streaks', title: 'Streaks' },
  cabinet: { pill: 'Cabinet', title: 'Trophy cabinet' },
  duos: { pill: 'Duos', title: 'Partnerships & rivalries' },
  milestones: { pill: 'Milestones', title: 'Milestones' },
  matches: { pill: 'Matches', title: 'Match records' },
}
type GroupId = keyof typeof GROUPS
const PILLS = (Object.keys(GROUPS) as GroupId[]).map((value) => ({ value, label: GROUPS[value].pill }))

const BADGES = { tied: 'Tied', live: 'Live', iron_man: 'Iron man' }
const MAX_TROPHIES = 5
const count = (n: number, one: string) => `${n} ${n === 1 ? one : `${one}s`}`

export default function Records() {
  const scroll = useRef<ScrollHandle>(null)
  return (
    <LeagueScreen title="Records" claimBanner scrollRef={scroll}>
      {(view) => (view.tier === 'public'
        ? <SignInPrompt tab="Records" signedIn={view.isAuthenticated} />
        : <Body view={view} onJump={(y) => scroll.current?.scrollTo({ y, animated: true })} />)}
    </LeagueScreen>
  )
}

function Body({ view: { weeks, league }, onJump }: { view: LeagueView; onJump: (y: number) => void }) {
  const [active, setActive] = useState<GroupId>('career')
  const [openKey, setOpenKey] = useState<string | null>('most_appearances')
  const tops = useRef<Partial<Record<GroupId, number>>>({})
  const data = computeRecords(weeks)

  if (data.totalGames === 0) return <T size={13} tone="faint" center style={{ paddingVertical: 64 }}>Records start once the first game is played.</T>

  // Groups sit directly in the scroll view, so their layout position is where to scroll to.
  const group = (id: GroupId, meta: string, children: React.ReactNode, footnote?: string) => (
    <View onLayout={(e) => { tops.current[id] = e.nativeEvent.layout.y }} style={{ gap: 10, marginTop: 14 }}>
      <Row style={{ justifyContent: 'space-between', paddingHorizontal: 4 }}>
        <T accessibilityRole="header" weight="heading" size={17} tone="text" style={{ letterSpacing: -0.34, flexShrink: 1 }}>{GROUPS[id].title}</T>
        <Label>{meta}</Label>
      </Row>
      <View style={s.group}>{children}</View>
      {footnote && <T size={11} tone="faint" style={{ marginHorizontal: 4 }}>{footnote}</T>}
    </View>
  )
  const rows = (records: LeagueRecord[]) => records.map((r, i) => (
    <RecordRow key={r.key} record={r} first={i === 0} open={openKey === r.key} onToggle={() => setOpenKey(openKey === r.key ? null : r.key)} />
  ))

  const { teamAB, biggestWin, milestones, rivalry, titles } = data
  const tenPlus = milestones.find((m) => m.threshold === 10)?.players ?? 0

  return (
    <>
      <Chips options={PILLS} value={active} onChange={(id) => { setActive(id); onJump(Math.max(0, (tops.current[id] ?? 0) - 12)) }} />

      {group('career', 'All-time tables', rows(data.career))}

      {group('streaks', 'Runs and form', (
        <>
          {rows(data.streaks)}
          {data.waitForWin && <RecordLine record={data.waitForWin} muted style={{ borderStyle: 'dashed', borderColor: color.borderStrong }} />}
        </>
      ))}

      {group('cabinet', `${count(data.quartersPlayed, 'quarter')} played`, (
        <View style={{ paddingHorizontal: 14, paddingVertical: 12 }}>
          <Row style={{ justifyContent: 'space-between', paddingBottom: 4 }}>
            <Label size={8.5} track={0.16}>Titles</Label>
            <Label size={8.5} track={0.16} tone="ghost">{count(data.quartersPlayed, 'quarter')}</Label>
          </Row>
          {titles.length === 0 && <T size={13} tone="faint">The first champion is crowned when a quarter finishes.</T>}
          {titles.map((t, i) => (
            <Row key={t.key} gap={12} style={{ paddingVertical: 8, borderTopWidth: i ? 1 : 0, borderColor: color.borderSoft }}>
              <View style={{ flex: 1, gap: 2 }}>
                <T weight="bold" size={13} tone={t.shared ? 'muted' : 'text'} numberOfLines={1}>{t.name}</T>
                <Label weight="monoRegular" track={0.12} numberOfLines={1}>{t.quarters}</Label>
              </View>
              <Row gap={3}>
                <View accessible accessibilityLabel={count(t.count, 'title')} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                  {Array.from({ length: Math.min(t.count, MAX_TROPHIES) }, (_, n) => <Icon key={n} name="trophy" size={13} tint={t.shared ? color.faint : color.lime} />)}
                  <T weight="mono" size={13} tone={t.shared ? 'faint' : 'lime'} style={{ minWidth: 22, textAlign: 'right' }}>{t.count}</T>
                </View>
              </Row>
            </Row>
          ))}
        </View>
      ), 'Fills out as more quarters are played.')}

      {group('duos', 'Team sheets', (
        <>
          {rows(data.duos)}
          {rivalry && (
            <View style={[s.block, data.duos.length > 0 && s.line]}>
              <Label size={8.5} track={0.16}>Biggest rivalry</Label>
              <Row gap={12}>
                <T weight="heading" size={14} tone="text" numberOfLines={1} style={{ flex: 1 }}>{`${rivalry.leader.name} v ${rivalry.trailer.name}`}</T>
                <T weight="heading" size={24} tone="sky" style={s.value}>{rivalry.games}</T>
              </Row>
              <Label weight="monoRegular" track={0.1} style={{ marginBottom: 8 }}>Games on opposite teams</Label>
              <SplitBar height={8} parts={[{ value: rivalry.leader.wins, tint: color.sky }, { value: rivalry.draws, tint: color.border }, { value: rivalry.trailer.wins, tint: color.ghost }]} />
              <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
                <Label track={0.12} tone="skyLight" numberOfLines={1} style={{ flexShrink: 1 }}>{`${rivalry.leader.name} ${rivalry.leader.wins}`}</Label>
                <Label track={0.12}>{count(rivalry.draws, 'draw')}</Label>
                <Label track={0.12} tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>{`${rivalry.trailer.name} ${rivalry.trailer.wins}`}</Label>
              </Row>
            </View>
          )}
        </>
      ))}

      {group('milestones', `${count(tenPlus, 'player')} with 10+`, (
        <>
          <View style={{ padding: 14, gap: 10 }}>
            <Label size={8.5} track={0.16}>Appearance badges</Label>
            <Row style={{ alignItems: 'stretch' }}>
              {milestones.map(({ threshold, players }) => (
                <View key={threshold} accessible style={[s.badge, players === 0 && { borderStyle: 'dashed', borderColor: color.borderStrong, backgroundColor: undefined, opacity: 0.8 }]}>
                  <View style={[s.circle, players === 0 && { borderStyle: 'dashed', borderColor: color.borderStrong }]}>
                    <T weight="heading" size={15} tone={players ? 'skyLight' : 'ghost'} maxFontSizeMultiplier={1.1}>{threshold}</T>
                  </View>
                  <Label size={8} track={0.1} tone={players ? 'muted' : 'ghost'} style={{ textAlign: 'center' }}>{players ? count(players, 'player') : 'Nobody yet'}</Label>
                </View>
              ))}
            </Row>
          </View>
          {data.nextMilestone && <RecordLine record={data.nextMilestone} />}
        </>
      ))}

      {group('matches', count(data.totalGames, 'game'), (
        <>
          {biggestWin && (
            <Row gap={12} style={{ paddingHorizontal: 14, paddingVertical: 12 }}>
              <View style={{ flex: 1, gap: 4 }}>
                <Label size={8.5} track={0.16}>Biggest win</Label>
                <T weight="heading" size={14} tone="text">{`${biggestWin.margin}-goal margin`}</T>
                <Label weight="monoRegular" track={0.1}>{`${biggestWin.date.replace(/^0/, '')} · Week ${biggestWin.week}`}</Label>
              </View>
              <Button small kind="outline" title="Match" label="See this match" icon={<Icon name="arrow-right" size={12} />}
                onPress={() => router.navigate({ pathname: '/[slug]/results', params: { slug: league.slug, week: `${biggestWin.season}-${biggestWin.week}` } })} />
            </Row>
          )}
          <View style={[s.block, biggestWin && s.line]}>
            <Label size={8.5} track={0.16}>Team A v Team B · All time</Label>
            <Row style={{ alignItems: 'baseline', marginBottom: 2 }}>
              <T weight="heading" size={28} tone="text" style={[s.value, { flex: 1 }]}>{teamAB.teamA}</T>
              <Label track={0.14}>{count(teamAB.draws, 'draw')}</Label>
              <T weight="heading" size={28} tone="text" style={[s.value, { flex: 1, textAlign: 'right' }]}>{teamAB.teamB}</T>
            </Row>
            <SplitBar height={8} parts={[{ value: teamAB.teamA, tint: color.sky }, { value: teamAB.draws, tint: color.border }, { value: teamAB.teamB, tint: color.violet }]} />
            <Row style={{ justifyContent: 'space-between', marginTop: 4 }}>
              <Label track={0.12} tone="skyLight">Team A</Label>
              <Label track={0.12} tone="violetLight">Team B</Label>
            </Row>
          </View>
        </>
      ))}
    </>
  )
}

function Summary({ record, muted }: { record: LeagueRecord; muted?: boolean }) {
  return (
    <View style={{ flex: 1, gap: 4 }}>
      <Label size={8.5} track={0.16} tone={muted ? 'ghost' : 'faint'}>{record.label}</Label>
      <Row gap={7}>
        <T weight="heading" size={14} tone={muted ? 'muted' : 'text'} numberOfLines={1} style={{ flexShrink: 1 }}>{record.holderLabel}</T>
        {record.badge && <Badge size={8} kind={record.badge === 'live' ? 'sky' : 'plain'} dot={record.badge === 'live'}>{BADGES[record.badge]}</Badge>}
      </Row>
      {record.note ? <Label weight="monoRegular" track={0.1}>{record.note}</Label> : null}
    </View>
  )
}

/** A record that never expands: Next to 50, the longest wait, and those nobody qualifies for yet. */
function RecordLine({ record, muted, first, style }: { record: LeagueRecord; muted?: boolean; first?: boolean; style?: object }) {
  return (
    <Row gap={12} style={[s.row, !first && s.line, style]}>
      <Summary record={record} muted={muted} />
      <T weight="heading" size={24} tone={muted ? 'faint' : 'sky'} style={s.value}>{record.value}</T>
    </Row>
  )
}

function RecordRow({ record, first, open, onToggle }: { record: LeagueRecord; first: boolean; open: boolean; onToggle: () => void }) {
  if (record.top.length === 0) return <RecordLine record={record} first={first} muted />
  return (
    <View style={!first && s.line}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={({ pressed }) => [s.row, s.rowButton, (open || pressed) && { backgroundColor: color.surface2 }]}>
        <Summary record={record} />
        <T weight="heading" size={24} tone="sky" style={s.value}>{record.value}</T>
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.faint} />
      </Pressable>
      {open && (
        <View style={s.top}>
          <Row style={{ justifyContent: 'space-between', paddingHorizontal: 4, paddingTop: 8, paddingBottom: 6 }}>
            <Label size={8.5} track={0.16} tone="ghost">{`Top ${record.top.length}`}</Label>
            <Label size={8.5} track={0.16} tone="ghost">{record.unit}</Label>
          </Row>
          {record.top.map((e, i) => (
            <Row key={`${e.name}-${i}`} style={[s.entry, i === 0 && { backgroundColor: alpha(color.sky, 7) }]}>
              <T weight="mono" size={10} tone={i ? 'ghost' : 'sky'} style={{ width: 14 }}>{i + 1}</T>
              <T weight={i ? 'bodyMedium' : 'bold'} size={13} tone={i ? 'muted' : 'text'} numberOfLines={1} style={{ flex: 1 }}>{e.name}</T>
              {e.sub ? <Label weight="monoRegular" track={0.08} tone="ghost">{e.sub}</Label> : null}
              <T weight="mono" size={12} tone={i ? 'text2' : 'sky'} style={{ minWidth: 40, textAlign: 'right' }}>{e.value}</T>
            </Row>
          ))}
          {record.foot ? <T size={11} tone="faint" style={{ marginHorizontal: 4, marginTop: 10 }}>{record.foot}</T> : null}
        </View>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  group: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  line: { borderTopWidth: 1, borderColor: color.border },
  row: { paddingHorizontal: 14, paddingVertical: 12 },
  rowButton: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  block: { gap: 4, paddingHorizontal: 14, paddingTop: 12, paddingBottom: 14 },
  value: { letterSpacing: -0.72, fontVariant: ['tabular-nums'] },
  top: { backgroundColor: color.surface2, borderTopWidth: 1, borderColor: color.borderSoft, paddingHorizontal: 14, paddingTop: 4, paddingBottom: 12 },
  entry: { borderRadius: radius.control, paddingHorizontal: 4, paddingVertical: 5 },
  badge: { flex: 1, alignItems: 'center', gap: 6, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 6, paddingTop: 12, paddingBottom: 10 },
  circle: { width: 38, height: 38, borderRadius: 19, borderWidth: 1, borderColor: color.sky, alignItems: 'center', justifyContent: 'center' },
})
