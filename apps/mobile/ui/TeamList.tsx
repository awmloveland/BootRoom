import type { Winner } from '@/lib/types'
import { StyleSheet, View } from 'react-native'
import { alpha, color, NameList, Num, radius, Row, T } from '~/ui'
import { You } from '~/ui/QuarterTable'

const SIDE = {
  A: { title: 'Team A', accent: color.sky, light: 'skyLight', text: 'text2', bg: color.teamA },
  B: { title: 'Team B', accent: color.violet, light: 'violetLight', text: 'violetText', bg: color.teamB },
} as const

export function TeamTitle({ team }: { team: 'A' | 'B' }) {
  return <T weight="heading" size={13} tone={SIDE[team].light} style={{ letterSpacing: 0.52, textTransform: 'uppercase' }}>{SIDE[team].title}</T>
}

/** A name on a tag in its team's colour. */
export function NameTag({ team, large, picked, children }: { team: 'A' | 'B' | null; large?: boolean; picked?: boolean; children: string }) {
  const side = team && SIDE[team]
  return (
    <View style={[s.tag, large && s.tagLarge, side && { borderColor: alpha(side.accent, team === 'A' ? 45 : 40), backgroundColor: side.bg }, picked && s.tagPicked]}>
      <T weight="medium" size={large ? 15 : 14} tone={side ? side.text : 'text3'} numberOfLines={1}>{children}</T>
    </View>
  )
}

/** Each side's first names on a line, for a game that has kicked off. */
export function TeamLines({ teamA, teamB, me, bare }: { teamA: string[]; teamB: string[]; me: string | null; bare?: boolean }) {
  return (
    <View>
      {(['A', 'B'] as const).map((team) => (
        <Row key={team} style={[s.teamLine, bare ? { paddingVertical: 4 } : team === 'B' && { borderTopWidth: 1, borderColor: color.borderSoft }]}>
          <View style={{ width: 66, paddingTop: 2 }}><TeamTitle team={team} /></View>
          <NameList names={team === 'A' ? teamA : teamB} me={me} />
        </Row>
      ))}
    </View>
  )
}

/** Both teams in one grid: Team A, row number, Team B (components/TeamList.tsx). The losing side dims. */
export function FaceOff({ teamA, teamB, ratingA, ratingB, winner, goalkeepers, me }: {
  teamA: string[]; teamB: string[]; ratingA?: number | null; ratingB?: number | null
  winner: Winner; goalkeepers: string[]; me: string | null
}) {
  const dim = { A: winner === 'teamB', B: winner === 'teamA' }

  const head = (team: 'A' | 'B', rating?: number | null) => (
    <Row gap={6} style={[s.head, { flexDirection: team === 'A' ? 'row-reverse' : 'row' }]}>
      <TeamTitle team={team} />
      {rating != null && <Num size={16} tone={SIDE[team].light}>{rating.toFixed(1)}</Num>}
    </Row>
  )

  const cell = (team: 'A' | 'B', name: string | undefined) => {
    if (name === undefined) return <View style={{ flex: 1 }} />
    const a = team === 'A'
    return (
      <View style={[s.player, { backgroundColor: SIDE[team].bg, borderColor: SIDE[team].accent }, a ? s.playerA : s.playerB, dim[team] && s.dim]}>
        {name === me && <You tint={SIDE[team].accent} />}
        <T weight="medium" size={14} tone={SIDE[team].text} numberOfLines={2} style={{ flexShrink: 1, textAlign: a ? 'right' : 'left' }}>
          {goalkeepers.includes(name) ? `${name} 🧤` : name}
        </T>
      </View>
    )
  }

  return (
    <View style={{ gap: 5 }}>
      <Row gap={6}>
        {head('A', ratingA)}
        <T weight="mono" size={10} tone="ghost" center style={s.index}>v</T>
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

const s = StyleSheet.create({
  tag: { height: 33, justifyContent: 'center', paddingHorizontal: 11, borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.tag, backgroundColor: color.surface2 },
  tagLarge: { height: 44, paddingHorizontal: 13, borderRadius: 9 },
  tagPicked: { borderWidth: 2, paddingHorizontal: 12, borderColor: '#fff' },
  teamLine: { alignItems: 'flex-start', paddingVertical: 10 },
  head: { flex: 1, justifyContent: 'space-between', paddingBottom: 8, borderBottomWidth: 1, borderColor: color.border },
  index: { width: 18 },
  player: { flex: 1, minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 7, paddingHorizontal: 10, paddingVertical: 6, borderRadius: radius.badge },
  playerA: { justifyContent: 'flex-end', borderRightWidth: 2 },
  playerB: { borderLeftWidth: 2 },
  dim: { opacity: 0.6 },
})
