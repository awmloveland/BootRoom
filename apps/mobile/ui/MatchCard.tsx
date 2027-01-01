// One week in the results list (components/MatchCard.tsx).
import { getMarginBarWidth, getMarginCaption } from '@/lib/standings'
import type { Week, Winner } from '@/lib/types'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { alpha, Button, cardShadow, color, Icon, Label, radius, Row, T, type Tone } from '~/ui'
import { FaceOff } from '~/ui/TeamList'
import { Badge } from '~/ui/Widget'

export function WeekTitle({ week, date, format, muted }: { week: number; date: string; format?: string | null; muted?: boolean }) {
  return (
    <View style={{ flex: 1, minWidth: 110, gap: 3 }}>
      <T weight="heading" size={14} tone={muted ? 'muted' : 'text'} style={{ letterSpacing: -0.14 }}>{`Week ${week}`}</T>
      <Label weight="monoRegular" size={9.5} track={0.14}>
        {date}
        {format ? <> · <Format format={format} /></> : null}
      </Label>
    </View>
  )
}

/** '6v5' keeps its small v inside an uppercase line. */
export function Format({ format }: { format: string }) {
  const uneven = /^(\d+)v(\d+)$/.exec(format)
  if (!uneven) return <>{format}</>
  return <>{uneven[1]}<Text style={{ textTransform: 'none' }}>v</Text>{uneven[2]}</>
}

const CHIP: Record<NonNullable<Winner>, { label: string; tone: Tone; border: string; bg?: string }> = {
  teamA: { label: 'Team A', tone: 'skyLight', border: alpha(color.sky, 40), bg: alpha(color.sky, 12) },
  teamB: { label: 'Team B', tone: 'violetLight', border: alpha(color.violet, 40), bg: alpha(color.violet, 12) },
  draw: { label: 'Drawn', tone: 'muted', border: color.borderStrong },
}

export function ResultChip({ winner, goalDifference }: { winner: Winner; goalDifference?: number | null }) {
  // Old rows can be marked played without a winner.
  if (!winner) return <Badge kind="dashed" size={10}>No result</Badge>
  const chip = CHIP[winner]
  const margin = winner !== 'draw' && goalDifference ? Math.abs(goalDifference) : 0
  return (
    <Row style={[s.chip, { borderColor: chip.border, backgroundColor: chip.bg }]}>
      <Label size={10} track={0.14} tone={chip.tone}>{chip.label}</Label>
      {margin > 0 && <T weight="mono" size={11} tone="lime" maxFontSizeMultiplier={1.4}>{`+${margin}`}</T>}
    </Row>
  )
}

function MarginBar({ winner, goalDifference, viewerWon }: { winner: NonNullable<Winner>; goalDifference?: number | null; viewerWon: boolean }) {
  const draw = winner === 'draw'
  const width = getMarginBarWidth(winner, goalDifference)
  return (
    <View style={{ marginTop: 16, gap: 7 }}>
      <View style={s.bar}>
        <View style={{ width: `${width}%`, backgroundColor: color.sky, opacity: draw ? 0.55 : winner === 'teamB' ? 0.5 : 1 }} />
        <View style={{ flex: 1, backgroundColor: color.violet, opacity: draw ? 0.55 : winner === 'teamA' ? 0.5 : 1 }} />
        {draw && <View style={s.level} />}
      </View>
      <Row style={{ justifyContent: 'space-between' }}>
        <Label size={8.5} track={0.14} tone={winner === 'teamB' ? 'faint' : 'skyLight'}>Team A</Label>
        <Label size={9.5} track={0.14} tone={draw ? 'muted' : 'lime'} style={{ flexShrink: 1, textAlign: 'center' }}>{getMarginCaption(winner, goalDifference, viewerWon)}</Label>
        <Label size={8.5} track={0.14} tone={winner === 'teamA' ? 'faint' : 'violetLight'}>Team B</Label>
      </Row>
    </View>
  )
}

export function MatchCard({ week, open, onToggle, me, goalkeepers, onEdit, onRecord, onShare, onNameGuest }: {
  week: Week; open: boolean; onToggle: () => void; me: string | null; goalkeepers: string[]
  /** Each action is left out when the viewer cannot do it. */
  onEdit?: () => void; onRecord?: () => void; onShare?: () => void; onNameGuest?: (guest: string) => void
}) {
  if (week.status === 'cancelled' || week.status === 'unrecorded') {
    const cancelled = week.status === 'cancelled'
    return (
      <View style={[s.card, s.quiet, cancelled ? { opacity: 0.6 } : { borderStyle: 'dashed' }]}>
        <Row style={s.head} gap={10}>
          <WeekTitle week={week.week} date={week.date} muted />
          <Badge kind={cancelled ? 'red' : 'dashed'}>{cancelled ? 'Cancelled' : 'Unrecorded'}</Badge>
          {onEdit && (
            <Pressable accessibilityRole="button" accessibilityLabel={`Edit week ${week.week}`} hitSlop={14} onPress={onEdit}>
              <Icon name="pencil" size={14} tint={color.ghost} />
            </Pressable>
          )}
        </Row>
      </View>
    )
  }

  const awaiting = week.status === 'scheduled'
  const played = week.status === 'played'
  const winners = week.winner === 'teamA' ? week.teamA : week.winner === 'teamB' ? week.teamB : []
  const notes = week.notes?.trim()

  return (
    <View style={[s.card, open && s.open]}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={({ pressed }) => [s.head, s.headRow, pressed && { backgroundColor: color.surface2 }]}>
        <WeekTitle week={week.week} date={week.date} format={week.format} />
        {played ? <ResultChip winner={week.winner} goalDifference={week.goal_difference} />
          : awaiting ? <Badge>Awaiting Result</Badge>
          : <Badge style={{ backgroundColor: color.border, borderColor: color.borderActive }}>DNF</Badge>}
        <Icon name={open ? 'chevron-up' : 'chevron-down'} size={15} tint={color.faint} />
      </Pressable>
      {open && (
        <View style={s.body}>
          <FaceOff teamA={week.teamA} teamB={week.teamB} ratingA={week.team_a_rating} ratingB={week.team_b_rating} winner={played ? week.winner : null} goalkeepers={goalkeepers} me={me} onNameGuest={onNameGuest} />
          {played && week.winner && <MarginBar winner={week.winner} goalDifference={week.goal_difference} viewerWon={!!me && winners.includes(me)} />}
          {(notes || onEdit || onRecord || onShare) && (
            <View style={s.foot}>
              {notes ? <T size={12} tone="muted" style={s.notes}>{notes}</T> : null}
              {(onEdit || onRecord || onShare) && (
                <Row>
                  {onEdit && <Button small kind="outline" title="Edit result" style={{ flex: 1 }} onPress={onEdit} />}
                  {onRecord && <Button small title="Record Result" style={{ flex: 1 }} onPress={onRecord} />}
                  {onShare && <Button small title="Share" style={{ flex: 1 }} onPress={onShare} />}
                </Row>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  )
}

/** A label between two hairlines: months, and heavier for years. */
export function ListDivider({ label, year }: { label: string; year?: boolean }) {
  const line = { flex: 1, height: 1, backgroundColor: year ? color.border : color.borderSoft }
  return (
    <Row gap={12} style={{ paddingHorizontal: 4, paddingVertical: 6 }}>
      <View style={line} />
      <Label accessibilityRole="header" size={year ? 10 : 9} track={0.2} tone={year ? 'faint' : 'ghost'}>{label}</Label>
      <View style={line} />
    </Row>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  open: { borderColor: color.borderActive, boxShadow: cardShadow },
  quiet: { backgroundColor: color.bg, borderColor: color.borderSoft },
  head: { paddingHorizontal: 18, paddingVertical: 12 },
  headRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  body: { borderTopWidth: 1, borderColor: color.border, paddingHorizontal: 18, paddingVertical: 16 },
  foot: { marginTop: 14, paddingTop: 14, gap: 8, borderTopWidth: 1, borderColor: color.border },
  notes: { fontStyle: 'italic', lineHeight: 18, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 12, paddingVertical: 9 },
  chip: { minHeight: 28, paddingHorizontal: 10, borderWidth: 1, borderRadius: radius.control },
  bar: { flexDirection: 'row', height: 12, gap: 2, borderRadius: 3, overflow: 'hidden', backgroundColor: color.bg },
  level: { position: 'absolute', left: '50%', top: 0, bottom: 0, width: 2, marginLeft: -1, backgroundColor: color.text },
})
