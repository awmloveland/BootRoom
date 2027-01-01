// The website's form controls: segmented pickers, the margin stepper, the
// switch, a select, and the pills players are picked with.
import type { Mentality, Strength, Winner } from '@/lib/types'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { alpha, color, Icon, Label, radius, Row, T, type Tone } from '~/ui'
import { Dialog } from '~/ui/Dialog'

/** A labelled control, with the small explanation the website puts under it. */
export function Group({ label, aside, hint, children }: { label: string; aside?: string; hint?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={{ gap: 6 }}>
      <Label>{label}{aside ? <Label tone="ghost">{` · ${aside}`}</Label> : null}</Label>
      {children}
      {hint ? <T size={11} tone="faint" style={{ lineHeight: 15 }}>{hint}</T> : null}
    </View>
  )
}

/** One joined row where a single segment is lit. */
export function Segments<V extends string>({ label, options, value, onChange, disabled, height = 36 }: {
  label: string; options: { value: V; label: string; spoken?: string }[]; value: V | null; onChange: (value: V) => void
  disabled?: boolean; height?: number
}) {
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel={label} style={[s.segments, disabled && s.off]}>
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="radio"
            accessibilityLabel={o.spoken ?? o.label}
            accessibilityState={{ checked: on, disabled }}
            disabled={disabled}
            onPress={() => { if (!on) onChange(o.value) }}
            hitSlop={{ top: 4, bottom: 4 }}
            style={[s.segment, { minHeight: height }, i > 0 && s.segmentRule, on && s.segmentOn]}
          >
            <Label track={0.12} tone={on ? 'skyLight' : 'muted'} style={{ textAlign: 'center' }}>{o.label}</Label>
          </Pressable>
        )
      })}
    </View>
  )
}

const STRENGTH: { value: Strength; label: string; short: string }[] = [
  { value: 'below', label: 'Below average', short: 'Below' },
  { value: 'average', label: 'Average', short: 'Avg' },
  { value: 'above', label: 'Above average', short: 'Above' },
]

export function StrengthPills({ value, onChange, disabled, short, height, label = 'Strength' }: {
  value: Strength | null; onChange: (value: Strength) => void; disabled?: boolean; short?: boolean; height?: number; label?: string
}) {
  return (
    <Segments label={label} value={value} onChange={onChange} disabled={disabled} height={height}
      options={STRENGTH.map((o) => ({ value: o.value, label: short ? o.short : o.label, spoken: o.label }))} />
  )
}

const MENTALITY: { value: Mentality; label: string; spoken: string }[] = [
  { value: 'goalkeeper', label: 'GK', spoken: 'Goalkeeper' },
  { value: 'defensive', label: 'DEF', spoken: 'Defensive' },
  { value: 'balanced', label: 'BAL', spoken: 'Balanced' },
  { value: 'attacking', label: 'ATT', spoken: 'Attacking' },
]

export function MentalityControl({ value, onChange, disabled, height, label = 'Mentality' }: {
  value: Mentality; onChange: (value: Mentality) => void; disabled?: boolean; height?: number; label?: string
}) {
  return <Segments label={label} value={value} onChange={onChange} disabled={disabled} height={height} options={MENTALITY} />
}

/** A whole number between minus and plus. */
export function Stepper({ label, value, onChange, min = 1, max = 20 }:
  { label: string; value: number; onChange: (value: number) => void; min?: number; max?: number }) {
  const step = (by: number, sign: string) => {
    const next = value + by
    const off = next < min || next > max
    return (
      <Pressable accessibilityRole="button" accessibilityLabel={by < 0 ? `Lower ${label}` : `Raise ${label}`} accessibilityState={{ disabled: off }}
        disabled={off} onPress={() => onChange(next)} hitSlop={6} style={[s.step, off && { opacity: 0.4 }]}>
        <T size={17} tone="muted">{sign}</T>
      </Pressable>
    )
  }
  return (
    <View style={s.stepper}>
      {step(-1, '−')}
      <View accessible accessibilityLabel={`${label}: ${value}`} style={s.stepValue}><T weight="mono" size={14} tone="text">{value}</T></View>
      {step(1, '+')}
    </View>
  )
}

export function Toggle({ label, value, onChange, disabled }: { label: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <Pressable accessibilityRole="switch" accessibilityLabel={label} accessibilityState={{ checked: value, disabled }} disabled={disabled} hitSlop={12}
      onPress={() => onChange(!value)} style={[s.toggle, { backgroundColor: value ? color.sky : color.borderStrong }, disabled && s.off]}>
      <View style={[s.knob, { backgroundColor: value ? color.skyInk : color.muted, marginLeft: value ? 16 : 0 }]} />
    </Pressable>
  )
}

/** A switch with its name and explanation on the left. */
export function ToggleRow({ label, hint, ...toggle }: { label: string; hint?: string; value: boolean; onChange: (value: boolean) => void; disabled?: boolean }) {
  return (
    <Row gap={12}>
      <View style={{ flex: 1, gap: 4 }}>
        <Label>{label}</Label>
        {hint ? <T size={11} tone="muted">{hint}</T> : null}
      </View>
      <Toggle label={label} {...toggle} />
    </Row>
  )
}

export type Outcome = NonNullable<Winner> | 'dnf'

const OUTCOME: Record<Outcome, { label: string; spoken: string; tone: Tone; border: string; bg: string }> = {
  teamA: { label: 'Team A', spoken: 'Team A won', tone: 'skyLight', border: alpha(color.sky, 50), bg: 'rgba(8,47,73,.6)' },
  draw: { label: 'Draw', spoken: 'Draw', tone: 'text3', border: color.borderActive, bg: color.border },
  teamB: { label: 'Team B', spoken: 'Team B won', tone: 'violetLight', border: alpha(color.violet, 50), bg: 'rgba(46,16,101,.5)' },
  dnf: { label: 'DNF', spoken: 'Did not finish', tone: 'text3', border: color.borderActive, bg: color.border },
}

export function OutcomePicker({ value, onChange, dnf }: { value: Outcome | null; onChange: (value: Outcome) => void; dnf?: boolean }) {
  const options: Outcome[] = dnf ? ['teamA', 'draw', 'teamB', 'dnf'] : ['teamA', 'draw', 'teamB']
  return (
    <View accessibilityRole="radiogroup" accessibilityLabel="Result" style={{ flexDirection: 'row', gap: 6 }}>
      {options.map((key) => {
        const look = OUTCOME[key]
        const on = key === value
        return (
          <Pressable key={key} accessibilityRole="radio" accessibilityLabel={look.spoken} accessibilityState={{ checked: on }} onPress={() => onChange(key)} hitSlop={{ top: 3, bottom: 3 }}
            style={[s.outcome, on && { borderColor: look.border, backgroundColor: look.bg }]}>
            <T weight="heading" size={12} tone={on ? look.tone : 'muted'}>{look.label}</T>
          </Pressable>
        )
      })}
    </View>
  )
}

/** The bordered list of rows in the website's pickers. */
export function PickList<V extends string>({ options, value, onPick, disabled }:
  { options: { value: V; label: string }[]; value?: V | ''; onPick: (value: V) => void; disabled?: boolean }) {
  return (
    <View style={s.list}>
      {options.map((o, i) => (
        <Pressable key={o.value} accessibilityRole="button" accessibilityState={{ selected: o.value === value, disabled }} disabled={disabled} onPress={() => onPick(o.value)}
          style={({ pressed }) => [s.option, i > 0 && { borderTopWidth: 1 }, pressed && { backgroundColor: color.surface3 }]}>
          <T size={14} tone={o.value === value ? 'skyLight' : 'text3'} style={{ flex: 1 }}>{o.label}</T>
          {o.value === value && <Icon name="check" size={14} tint={color.sky} />}
        </Pressable>
      ))}
    </View>
  )
}

/** Looks like a text box; opens the choices in a dialog. */
export function Select<V extends string>({ label, value, options, onChange, placeholder = 'Select…', disabled }: {
  label: string; value: V | ''; options: { value: V; label: string }[]; onChange: (value: V) => void; placeholder?: string; disabled?: boolean
}) {
  const [open, setOpen] = useState(false)
  const chosen = options.find((o) => o.value === value)
  return (
    <>
      <Pressable accessibilityRole="button" accessibilityLabel={`${label}: ${chosen?.label ?? 'not chosen'}`} disabled={disabled} onPress={() => setOpen(true)}
        style={[s.select, open && { borderColor: color.sky }, disabled && s.off]}>
        <T size={14} weight="bodyMedium" tone={chosen ? 'text' : 'ghost'} numberOfLines={1} style={{ flex: 1 }}>{chosen?.label ?? placeholder}</T>
        <Icon name="chevron-down" size={13} tint={color.faint} />
      </Pressable>
      {open && (
        <Dialog title={label} onClose={() => setOpen(false)}>
          <PickList options={options} value={value} onPick={(v) => { onChange(v); setOpen(false) }} />
        </Dialog>
      )}
    </>
  )
}

/** A name to tap on or off. `onRemove` makes a tap take it away, for guests and new players. */
export function PlayerPill({ name, on, onPress, onRemove, dashed }:
  { name: string; on?: boolean; onPress?: () => void; onRemove?: () => void; dashed?: boolean }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={onRemove ? `Remove ${name}` : name}
      accessibilityState={{ selected: on }}
      onPress={onRemove ?? onPress}
      hitSlop={4}
      style={[s.pill, on && s.pillOn, dashed && s.pillDashed]}
    >
      <T weight="medium" size={12} tone={on ? 'skyLight' : dashed ? 'faint' : 'text3'}>{name}</T>
      {onRemove && <Icon name="x" size={10} tint={color.sky} stroke={2.4} />}
    </Pressable>
  )
}

/** A card inside a dialog: one guest, one new player, one summary line. */
export const panel = { borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, padding: 12 } as const

/** Advice in a tinted box. */
export function Warning({ children, tone = 'red' }: { children: React.ReactNode; tone?: 'red' | 'warning' }) {
  return (
    <View style={{ borderWidth: 1, borderRadius: radius.control, borderColor: alpha(color[tone], 40), backgroundColor: alpha(color[tone], 10), paddingHorizontal: 12, paddingVertical: 8 }}>
      <T size={12} tone={tone} style={{ lineHeight: 18 }}>{children}</T>
    </View>
  )
}

const s = StyleSheet.create({
  off: { opacity: 0.5 },
  segments: { flexDirection: 'row', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, overflow: 'hidden' },
  segment: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  segmentRule: { borderLeftWidth: 1, borderColor: color.borderStrong },
  segmentOn: { backgroundColor: 'rgba(8,47,73,.6)' },
  stepper: { flexDirection: 'row', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, overflow: 'hidden' },
  step: { width: 36, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: color.surface },
  stepValue: { width: 42, height: 36, alignItems: 'center', justifyContent: 'center', backgroundColor: color.bg, borderLeftWidth: 1, borderRightWidth: 1, borderColor: color.borderStrong },
  toggle: { width: 36, height: 20, borderRadius: 10, padding: 2 },
  knob: { width: 16, height: 16, borderRadius: 8 },
  outcome: { flex: 1, minHeight: 38, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2 },
  select: { minHeight: 40, flexDirection: 'row', alignItems: 'center', gap: 8, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface2, paddingHorizontal: 12 },
  list: { borderWidth: 1, borderColor: color.border, borderRadius: 8, overflow: 'hidden' },
  option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 10, borderColor: color.borderSoft },
  pill: { minHeight: 32, flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: color.border, borderRadius: radius.control, backgroundColor: color.surface, paddingHorizontal: 12 },
  pillOn: { borderColor: alpha(color.sky, 50), backgroundColor: color.teamA },
  pillDashed: { borderStyle: 'dashed', borderColor: color.borderStrong, backgroundColor: 'transparent' },
})
