// The next game at the top of Overview, in every state: not picked, teams set,
// waiting for its result, or cancelled. Admins run the match from here.
import { formatKickoffTime, formatLongFixtureDate } from '@/lib/dates'
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { fullGameDay, gameDay, weekAfter } from '~/lib/when'
import { useNextGame } from '~/providers/GameProvider'
import type { LeagueView } from '~/providers/LeagueProvider'
import { alpha, Button, cardShadow, color, H, Label, Notice, radius, Row, ShareButton, T } from '~/ui'
import { Glow } from '~/ui/Glow'
import { NameTag, TeamLines } from '~/ui/TeamList'
import { Badge } from '~/ui/Widget'

/** The lead card of a page: a tinted edge with the same colour glowing in its corner. */
export function LeadCard({ tint, label, badge, title, actions, children }: {
  tint: string; label: string; badge: ReactNode; title: ReactNode; actions?: ReactNode; children?: ReactNode
}) {
  return (
    <View style={[s.card, { borderColor: alpha(tint, 45) }]}>
      <View style={s.body}>
        <Glow spots={[{ tint, opacity: 0.18, x: '0%', y: '0%', r: '60%' }]} />
        <Row style={{ minHeight: 26 }}>
          <Label numberOfLines={1} style={{ flex: 1 }}>{label}</Label>
          {badge}
        </Row>
        <H size={30} maxFontSizeMultiplier={1.2} style={{ marginTop: 10, lineHeight: 35 }}>{title}</H>
        {children}
      </View>
      {actions ? <Row style={s.actions}>{actions}</Row> : null}
    </View>
  )
}

const Sub = ({ children }: { children: string }) => <T size={15} tone="muted" style={{ marginTop: 6, lineHeight: 21 }}>{children}</T>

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
        <LeadCard tint={color.red} label={when} badge={<Badge kind="red">Cancelled</Badge>} title="This week is off"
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
        <LeadCard tint={color.warning} label={`Next game · Week ${week}`} badge={<Badge kind="warning">No teams</Badge>} title={gameDay(date, kickoff)}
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
        <LeadCard tint={color.warning} label={`Week ${week} · ${kicked ? `Kicked off ${kicked}` : formatLongFixtureDate(date)}`}
          badge={<Badge kind="warning">{isAdmin ? 'Result needed' : 'Awaiting result'}</Badge>}
          title={isAdmin ? 'Who won?' : 'Waiting for the result'}
          actions={isAdmin && <Button small title="Enter result" style={wide} onPress={() => game.enterResult()} />}>
          {!isAdmin && <Sub>It shows here once an admin adds it.</Sub>}
          <View style={{ marginTop: 6, marginBottom: -6 }}><TeamLines teamA={teamA} teamB={teamB} me={me} /></View>
        </LeadCard>
        {error}
      </>
    )
  }

  const mine = me && teamA.includes(me) ? 'A' : me && teamB.includes(me) ? 'B' : null
  const [with_, against] = mine === 'B' ? [teamB, teamA] : [teamA, teamB]
  return (
    <>
      <LeadCard tint={mine === 'B' ? color.violet : color.sky} label={when} badge={<Badge kind="sky" dot>Teams set</Badge>}
        title={mine ? <>You’re on <T weight="heading" size={30} tone={mine === 'A' ? 'skyLight' : 'violetLight'}>{`Team ${mine}`}</T></> : me ? 'You’re not playing' : 'Teams are set'}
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

const s = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  body: { paddingHorizontal: 16, paddingVertical: 15 },
  names: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  actions: { borderTopWidth: 1, borderColor: color.border, backgroundColor: alpha(color.sky, 6), paddingHorizontal: 16, paddingVertical: 11 },
})
