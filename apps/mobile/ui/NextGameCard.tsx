// What leads Overview: the next game in every state (not picked, teams set,
// waiting for its result, or cancelled), or the result on the day of a game.
// Admins run the match from here.
import { formatKickoffTime } from '@/lib/dates'
import { getMarginBarWidth, ordinalSuffix } from '@/lib/standings'
import { computeQuarterlyTable, getQuarterStanding } from '@/lib/sidebar-stats'
import type { Week } from '@/lib/types'
import { useState, type ReactNode } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { fullGameDay, gameDay, longDate, shortGameDay, weekAfter } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import type { LeagueView } from '~/providers/LeagueProvider'
import { Button, cardShadow, color, H, Icon, Label, Notice, Num, radius, Row, ShareButton, T } from '~/ui'
import { Glow } from '~/ui/Glow'
import { NameTag, TeamLines } from '~/ui/TeamList'
import { shareMatch } from '~/ui/share'
import { WeekEditor } from '~/ui/WeekEditor'
import { Badge, SplitBar } from '~/ui/Widget'

/** The raised card a page opens with. Sky light in its corner, violet when it is about Team B. */
function LeadCard({ violet, label, badge, title, aside, actions, children }: {
  violet?: boolean; label: string; badge: ReactNode; title: ReactNode; aside?: ReactNode; actions?: ReactNode; children?: ReactNode
}) {
  return (
    <View style={s.card}>
      <Glow spots={[{ tint: violet ? color.violet : color.sky, opacity: 0.2, x: '0%', y: '0%', r: '62%' }]} />
      <Row style={{ minHeight: 26 }}>
        <Label numberOfLines={1} style={{ flex: 1 }}>{label}</Label>
        {badge}
      </Row>
      <Row gap={12} style={{ marginTop: 11 }}>
        <H size={32} maxFontSizeMultiplier={1.2} style={{ flex: 1, lineHeight: 36 }}>{title}</H>
        {aside}
      </Row>
      {children}
      {actions ? <Row style={{ marginTop: 16 }}>{actions}</Row> : null}
    </View>
  )
}

const Sub = ({ children }: { children: string }) => <T size={15} tone="muted" style={{ marginTop: 7, lineHeight: 21 }}>{children}</T>

function Names({ label, team, names }: { label: string; team: 'A' | 'B'; names: string[] }) {
  return (
    <View style={{ marginTop: 13, gap: 8 }}>
      <Label tone={team === 'A' ? 'skyLight' : 'violetLight'}>{label}</Label>
      <View style={s.names}>{names.map((n) => <NameTag key={n} team={team}>{n}</NameTag>)}</View>
    </View>
  )
}

export function NextGameCard({ view: { isAdmin, claim } }: { view: LeagueView }) {
  const game = useNextGame()
  if (!game) return null
  const { week, date, kickoff, state, lineup, busy } = game
  const when = `Week ${week} · ${gameDay(date, kickoff)}`
  const error = game.error ? <Notice tone="redLight">{game.error}</Notice> : null
  const wide = { flex: 1 }

  if (state === 'cancelled') {
    return (
      <>
        <LeadCard label={when} badge={<Badge kind="red">Cancelled</Badge>} title="This week is cancelled"
          actions={isAdmin && game.reactivate && <Button small kind="outline" title="Put it back on" busy={busy} style={wide} onPress={game.reactivate} />}>
          <Sub>{`The next game is ${fullGameDay(weekAfter(date), kickoff)}.`}</Sub>
        </LeadCard>
        {error}
      </>
    )
  }

  if (state === 'none' || !lineup) {
    return (
      <>
        <LeadCard label={`Next game · Week ${week}`} badge={<Badge kind="dashed">No teams</Badge>} title={gameDay(date, kickoff)}
          actions={isAdmin && (
            <>
              <Button small kind="outline" title="Cancel game" disabled={busy} style={wide} onPress={game.cancel} />
              <Button small title="Pick teams" style={{ flex: 1.3 }} onPress={game.pickTeams} />
            </>
          )}>
          <Sub>Teams haven’t been picked yet.</Sub>
        </LeadCard>
        {error}
      </>
    )
  }

  const { teamA, teamB } = lineup
  const me = claim.playerName
  if (state === 'played') {
    const kicked = formatKickoffTime(kickoff)
    return (
      <>
        <LeadCard label={`Week ${week} · ${kicked ? `Kicked off ${kicked}` : longDate(date)}`}
          badge={<Badge kind="warning">{isAdmin ? 'Result needed' : 'Awaiting result'}</Badge>}
          title={isAdmin ? 'Who won?' : 'Waiting for the result'}
          actions={isAdmin && <Button small title="Enter result" style={wide} onPress={() => game.enterResult()} />}>
          {!isAdmin && <Sub>It shows here once an admin adds it.</Sub>}
          <View style={{ marginTop: 9, marginBottom: -7 }}><TeamLines teamA={teamA} teamB={teamB} me={me} /></View>
        </LeadCard>
        {error}
      </>
    )
  }

  const mine = me && teamA.includes(me) ? 'A' : me && teamB.includes(me) ? 'B' : null
  const [with_, against] = mine === 'B' ? [teamB, teamA] : [teamA, teamB]
  return (
    <>
      <LeadCard violet={mine === 'B'} label={when} badge={<Badge kind="sky" dot>Teams set</Badge>}
        title={mine ? <>You’re on <T weight="heading" size={32} tone={mine === 'A' ? 'skyLight' : 'violetLight'}>{`Team ${mine}`}</T></> : me ? 'You’re not playing' : 'Teams are set'}
        actions={isAdmin ? (
          <>
            <Button small kind="outline" title="Edit teams" style={wide} onPress={game.pickTeams} />
            <ShareButton kind="primary" title="Share teams" style={wide} onPress={game.share} />
          </>
        ) : <ShareButton title="Share teams" style={wide} onPress={game.share} />}>
        {mine ? (
          <>
            <Names label="With you" team={mine} names={with_.filter((n) => n !== me)} />
            <Names label="Against" team={mine === 'A' ? 'B' : 'A'} names={against} />
          </>
        ) : (
          <>
            <Names label="Team A" team="A" names={teamA} />
            <Names label="Team B" team="B" names={teamB} />
          </>
        )}
      </LeadCard>
      {error}
    </>
  )
}

/** What the last result did to the viewer's place in its quarter. Nothing when they did not play. */
function placeAfter(view: LeagueView, week: Week): string | null {
  const me = view.claim.playerName
  if (!me || week.status !== 'played' || ![...week.teamA, ...week.teamB].includes(me)) return null
  const now = computeQuarterlyTable(view.weeks, undefined, view.dayIndex)
  const standing = getQuarterStanding(now.allEntries, me)
  if (!standing || now.isHoldover) return null
  const before = computeQuarterlyTable(view.weeks.filter((w) => w !== week), undefined, view.dayIndex)
  const old = before.displayQ === now.displayQ && !before.isHoldover ? getQuarterStanding(before.allEntries, me) : null
  const from = old && old.entry.played > 0 ? old.position : null
  const table = `the Q${now.displayQ} table`
  const { position, jointTop } = standing
  if (jointTop) return `You’re joint top of ${table}.`
  if (position === 1) {
    const clear = now.allEntries[1] ? standing.entry.points - now.allEntries[1].points : 0
    return `You ${from === 1 ? 'stay' : 'go'} top of ${table}${clear > 0 ? `, ${clear} ${clear === 1 ? 'point' : 'points'} clear` : ''}.`
  }
  const place = `${position}${ordinalSuffix(position)} in ${table}.`
  return from === null ? `You’re ${place}` : position < from ? `You go up to ${place}` : position > from ? `You drop to ${place}` : `You stay ${place}`
}

/** Leads Overview on the day of a game, once its result is in. */
export function FullTimeCard({ view, week }: { view: LeagueView; week: Week }) {
  const [editing, setEditing] = useState(false)
  const me = view.claim.playerName
  const side = me && week.teamA.includes(me) ? 'teamA' : me && week.teamB.includes(me) ? 'teamB' : null
  const winner = week.status === 'played' ? week.winner : null
  const won = winner === 'teamA' || winner === 'teamB'
  const lost = won && side !== null && side !== winner
  const margin = won ? Math.abs(week.goal_difference ?? 0) : 0
  const width = winner ? getMarginBarWidth(winner, week.goal_difference) : 0
  const place = placeAfter(view, week)
  const title = week.status === 'dnf' ? 'Didn’t finish'
    : !won ? (side ? 'Your team drew' : 'Honours even')
    : side ? `Your team ${lost ? 'lost' : 'won'}`
    : <><T weight="heading" size={32} tone={winner === 'teamA' ? 'skyLight' : 'violetLight'}>{winner === 'teamA' ? 'Team A' : 'Team B'}</T> won</>
  const wide = { flex: 1 }
  return (
    <>
      <LeadCard violet={side === 'teamB' || (!side && winner === 'teamB')} label={`Week ${week.week} · ${longDate(week.date)}`} badge={<Badge>Full time</Badge>} title={title}
        aside={margin > 0 && <Num size={42} tone={lost ? 'text' : 'lime'} style={{ lineHeight: 46 }}>{`${lost ? '−' : '+'}${margin}`}</Num>}
        actions={view.isAdmin ? (
          <>
            <Button small kind="outline" title="Edit match" style={wide} onPress={() => setEditing(true)} />
            <ShareButton kind="primary" title="Share result" style={wide} onPress={() => shareMatch(view, week)} />
          </>
        ) : <ShareButton title="Share result" style={wide} onPress={() => shareMatch(view, week)} />}>
        {place && <Sub>{place}</Sub>}
        {winner && <View style={{ marginTop: 14 }}><SplitBar height={12} parts={[{ value: width, tint: color.sky }, { value: 100 - width, tint: color.violet }]} /></View>}
        <View style={{ marginTop: 9, marginBottom: -7 }}><TeamLines teamA={week.teamA} teamB={week.teamB} me={me} /></View>
      </LeadCard>
      {editing && <WeekEditor leagueId={view.league.id} week={week} players={view.players} me={me} onClose={(changed) => { setEditing(false); if (changed) view.reload() }} />}
    </>
  )
}

/** One step an admin can take next, as words in sky. */
export function NextGameAction() {
  const action = useNextGame()?.action
  if (!action) return null
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ busy: action.busy }} disabled={action.busy} onPress={action.onPress} hitSlop={{ left: 12, right: 12 }} style={({ pressed }) => [{ minHeight: 44, justifyContent: 'center' }, (pressed || action.busy) && { opacity: 0.5 }]}>
      <T weight="heading" size={15} tone="sky" maxFontSizeMultiplier={1.2}>{action.title}</T>
    </Pressable>
  )
}

/** The game after the one that has just finished. */
export function NextGameLine({ isAdmin }: { isAdmin: boolean }) {
  const game = useNextGame()
  if (!game) return null
  return (
    <Row gap={12} style={s.line}>
      <Icon name="calendar" size={21} tint={color.sky} />
      <View style={{ flex: 1, gap: 1 }}>
        <H header={false}>{`Week ${game.week}`}</H>
        <T tone={game.error ? 'redLight' : 'muted'}>{game.error ?? shortGameDay(game.date, game.kickoff)}</T>
      </View>
      {isAdmin && <NextGameAction />}
    </Row>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.card, backgroundColor: color.surface3, overflow: 'hidden', boxShadow: cardShadow, paddingHorizontal: 16, paddingTop: 15, paddingBottom: 16 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  line: { minHeight: 62, paddingHorizontal: 14, paddingVertical: 9, borderWidth: 1, borderColor: color.border, borderRadius: radius.tile, backgroundColor: color.surface },
})
