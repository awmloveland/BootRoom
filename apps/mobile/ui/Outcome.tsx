// The questions behind a result, shared by entering one and fixing one later.
import type { Winner } from '@/lib/types'
import { Pressable, StyleSheet, View } from 'react-native'
import { haptic } from '~/lib/haptics'
import { alpha, Button, color, Field, font, H, Icon, NameList, Num, radius, Row, T } from '~/ui'

export type Outcome = NonNullable<Winner> | 'dnf'

/** The most the result routes take. */
const MAX_MARGIN = 99
export const marginOf = (typed: string) => Math.min(Number(typed), MAX_MARGIN)

export const outcomeTitle = (outcome: Outcome) =>
  ({ teamA: 'Team A won', teamB: 'Team B won', draw: 'Draw', dnf: 'Didn’t finish' })[outcome]
export const outcomeTone = (outcome: Outcome) => (outcome === 'teamA' ? 'skyLight' : outcome === 'teamB' ? 'violetLight' : 'text')

export function WhoWon({ teamA, teamB, me, disabled, onPick }: { teamA: string[]; teamB: string[]; me: string | null; disabled?: boolean; onPick: (outcome: Outcome) => void }) {
  return (
    <View style={{ gap: 14 }}>
      {(['teamA', 'teamB'] as const).map((side) => {
        const a = side === 'teamA'
        return (
          <Pressable key={side} accessibilityRole="button" accessibilityLabel={`${outcomeTitle(side)}. ${(a ? teamA : teamB).join(', ')}`} disabled={disabled} onPress={() => onPick(side)}
            style={({ pressed }) => [s.team, a ? s.teamA : s.teamB, (pressed || disabled) && { opacity: 0.7 }]}>
            <View style={{ flex: 1, gap: 8 }}>
              <H header={false} size={22} tone={a ? 'skyLight' : 'violetLight'}>{a ? 'Team A' : 'Team B'}</H>
              <Row><NameList names={a ? teamA : teamB} me={me} /></Row>
            </View>
            <Icon name="chevron-right" size={22} tint={a ? color.skyLight : color.violetLight} stroke={2.2} />
          </Pressable>
        )
      })}
      <Row gap={10}>
        <Button kind="outline" title="Draw" disabled={disabled} style={s.other} onPress={() => onPick('draw')} />
        <Button kind="outline" title="Didn’t finish" disabled={disabled} style={s.other} onPress={() => onPick('dnf')} />
      </Row>
    </View>
  )
}

const Winners = ({ outcome, children }: { outcome: Outcome; children: string }) => (
  <T size={16} tone="muted"><T size={16} weight="medium" tone={outcomeTone(outcome)}>{outcome === 'teamA' ? 'Team A' : 'Team B'}</T>{` won. ${children}`}</T>
)

/** One tap for 1 to 9. Anything more is typed, because the exact number feeds the table and the stats. */
export function ByHowMany({ outcome, disabled, onPick, onMore }: { outcome: Outcome; disabled?: boolean; onPick: (margin: number) => void; onMore: () => void }) {
  return (
    <>
      <Winners outcome={outcome}>Pick the goal difference.</Winners>
      <View style={s.grid}>
        {Array.from({ length: 9 }, (_, i) => i + 1).map((n) => (
          <View key={n} style={s.cell}>
            <Pressable accessibilityRole="button" accessibilityLabel={`Won by ${n}`} disabled={disabled} onPress={() => { haptic.tick(); onPick(n) }}
              style={({ pressed }) => [s.number, pressed && { borderColor: color.sky, backgroundColor: '#102d40' }, disabled && { opacity: 0.6 }]}>
              <Num size={34}>{n}</Num>
            </Pressable>
          </View>
        ))}
      </View>
      <Pressable accessibilityRole="button" accessibilityLabel="10 or more. Type the exact number" disabled={disabled} onPress={onMore} style={({ pressed }) => [s.more, pressed && { opacity: 0.7 }]}>
        <View style={{ flex: 1, gap: 2 }}>
          <T weight="medium" size={16} tone="text">10 or more</T>
          <T size={14} tone="muted">Type the exact number</T>
        </View>
        <Icon name="chevron-right" size={18} tint={color.faint} stroke={2.2} />
      </Pressable>
    </>
  )
}

export function ExactMargin({ outcome, value, onChange }: { outcome: Outcome; value: string; onChange: (value: string) => void }) {
  return (
    <>
      <Winners outcome={outcome}>Type the goal difference.</Winners>
      <Field accessibilityLabel="Goal difference" value={value} onChangeText={(v) => onChange(v.replace(/\D/g, '').replace(/^0+/, ''))} keyboardType="number-pad" maxLength={2} autoFocus maxFontSizeMultiplier={1.2} style={s.exact} />
    </>
  )
}

const s = StyleSheet.create({
  team: { minHeight: 122, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 16, borderWidth: 1, borderRadius: radius.card },
  teamA: { borderColor: alpha(color.sky, 50), backgroundColor: color.teamA },
  teamB: { borderColor: alpha(color.violet, 50), backgroundColor: color.teamB },
  other: { flex: 1, minHeight: 64 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', margin: -5 },
  cell: { width: '33.333%', padding: 5 },
  number: { height: 92, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface },
  more: { minHeight: 68, flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 12, borderWidth: 1, borderColor: color.border, borderRadius: radius.tile, backgroundColor: color.surface },
  exact: { height: 132, borderRadius: radius.card, textAlign: 'center', fontSize: 72, fontFamily: font.mono, letterSpacing: -3.6 },
})
