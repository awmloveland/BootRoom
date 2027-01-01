import { isGuestName } from '@/lib/guestName'
import type { Winner } from '@/lib/types'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, color, Label, radius, Row, T } from '~/ui'
import { You } from '~/ui/QuarterTable'

const SIDE = {
  A: { title: 'Team A', accent: color.sky, light: 'skyLight', text: 'text2', bg: color.teamA },
  B: { title: 'Team B', accent: color.violet, light: 'violetLight', text: 'violetText', bg: color.teamB },
} as const

function TeamTitle({ team }: { team: 'A' | 'B' }) {
  return <T weight="heading" size={12} tone={SIDE[team].light} style={{ letterSpacing: 0.48, textTransform: 'uppercase' }}>{SIDE[team].title}</T>
}

/** Both teams in one grid: Team A, row number, Team B (components/TeamList.tsx). The losing side dims. */
export function FaceOff({ teamA, teamB, ratingA, ratingB, winner, goalkeepers, me, onNameGuest }: {
  teamA: string[]; teamB: string[]; ratingA?: number | null; ratingB?: number | null
  winner: Winner; goalkeepers: string[]; me: string | null
  /** Puts "+ Add" beside each guest, to swap them for a real player. */
  onNameGuest?: (guest: string) => void
}) {
  const dim = { A: winner === 'teamB', B: winner === 'teamA' }

  const head = (team: 'A' | 'B', rating?: number | null) => (
    <Row gap={6} style={[s.head, { flexDirection: team === 'A' ? 'row-reverse' : 'row' }, dim[team] && s.dim]}>
      <TeamTitle team={team} />
      {rating != null && <T weight="mono" size={14} tone={SIDE[team].light} maxFontSizeMultiplier={1.2}>{rating.toFixed(3)}</T>}
    </Row>
  )

  const cell = (team: 'A' | 'B', name: string | undefined) => {
    if (name === undefined) return <View style={{ flex: 1 }} />
    const a = team === 'A'
    const add = onNameGuest && isGuestName(name) && (
      <Pressable accessibilityRole="button" accessibilityLabel={`Add player: ${name}`} hitSlop={12} onPress={() => onNameGuest(name)}>
        <Label size={8.5} track={0.12} tone={SIDE[team].light}>+ Add</Label>
      </Pressable>
    )
    return (
      <View style={[
        s.player, { backgroundColor: SIDE[team].bg, borderColor: SIDE[team].accent }, a ? s.playerA : s.playerB, dim[team] && s.dim,
        add && { justifyContent: 'space-between', outlineWidth: 1, outlineOffset: -1, outlineStyle: 'dashed', outlineColor: alpha(SIDE[team].accent, 50) },
      ]}>
        {a && add}
        {name === me && <You tint={SIDE[team].accent} />}
        <T weight="medium" size={12} tone={SIDE[team].text} style={{ flexShrink: 1, textAlign: a ? 'right' : 'left' }}>
          {goalkeepers.includes(name) ? `${name} 🧤` : name}
        </T>
        {!a && add}
      </View>
    )
  }

  return (
    <View style={{ gap: 5 }}>
      <Row gap={6}>
        {head('A', ratingA)}
        <T weight="mono" size={9} tone="ghost" center style={s.index}>v</T>
        {head('B', ratingB)}
      </Row>
      {Array.from({ length: Math.max(teamA.length, teamB.length) }, (_, i) => (
        <Row key={i} gap={6} style={{ alignItems: 'stretch' }}>
          {cell('A', teamA[i])}
          <T weight="monoRegular" size={9} tone="dim" center accessible={false} style={[s.index, { alignSelf: 'center' }]}>{i + 1}</T>
          {cell('B', teamB[i])}
        </Row>
      ))}
    </View>
  )
}

/** One side of the Overview's next game card. */
export function TeamColumn({ team, players, me }: { team: 'A' | 'B'; players: string[]; me: string | null }) {
  const side = SIDE[team]
  return (
    <View style={{ flex: 1, gap: 5 }}>
      <Row style={s.columnHead}>
        <TeamTitle team={team} />
        {me !== null && players.includes(me) && <You tint={side.accent}>Your team</You>}
      </Row>
      {players.map((name) => (
        <View key={name} style={[s.player, s.playerB, { justifyContent: 'space-between', backgroundColor: side.bg, borderColor: side.accent }]}>
          <T weight={name === me ? 'bold' : 'medium'} size={12} tone={side.text} numberOfLines={1} style={{ flexShrink: 1 }}>{name}</T>
          {name === me && <T weight="mono" size={7.5} tone={side.light} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>You</T>}
        </View>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  head: { flex: 1, justifyContent: 'space-between', paddingBottom: 8, borderBottomWidth: 1, borderColor: color.border },
  columnHead: { minHeight: 26, justifyContent: 'space-between', paddingBottom: 8, marginBottom: 3, borderBottomWidth: 1, borderColor: color.border },
  index: { width: 28 },
  player: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 10, paddingVertical: 7, borderRadius: radius.control },
  playerA: { flex: 1, justifyContent: 'flex-end', borderRightWidth: 2 },
  playerB: { borderLeftWidth: 2, flexGrow: 1, flexBasis: 0 },
  dim: { opacity: 0.6 },
})
