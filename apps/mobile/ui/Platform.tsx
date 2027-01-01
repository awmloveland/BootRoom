// Pieces shared by the platform admin screens (components/platform/ui.tsx,
// PlatformHeader.tsx and UsageCharts.tsx).
import type { LeagueStatus } from '@/lib/platform'
import type { PlatformLeague } from '@/lib/types'
import type { UsageDay } from '@/lib/usageSummary'
import { formatDay } from '@/lib/platform'
import { router } from 'expo-router'
import { Pressable, StyleSheet, View } from 'react-native'
import { color, Icon, Label, radius, Row, T } from '~/ui'
import { Badge } from '~/ui/Widget'

const BAR = '#0ea5e9'

export function PlatformHeader({ active }: { active: 'overview' | 'usage' }) {
  const tab = (key: 'overview' | 'usage', label: string, icon: 'layout-grid' | 'chart-column') => (
    <Pressable accessibilityRole="tab" accessibilityState={{ selected: active === key }} style={[s.tab, active === key && { borderColor: color.sky }]}
      onPress={() => { if (active !== key) router.replace(key === 'usage' ? '/platform/usage' : '/platform') }}>
      <Icon name={icon} size={13} tint={active === key ? color.text : color.muted} />
      <Label size={10.5} track={0.14} tone={active === key ? 'text' : 'muted'}>{label}</Label>
    </Pressable>
  )
  return (
    <View style={{ marginBottom: 4 }}>
      <Label track={0.2} tone="lime">Developers only</Label>
      <T accessibilityRole="header" weight="heading" tone="text" size={26} style={{ letterSpacing: -0.9, marginTop: 8 }}>Platform</T>
      <View style={s.tabs}>{tab('overview', 'Overview', 'layout-grid')}{tab('usage', 'Usage', 'chart-column')}</View>
    </View>
  )
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ marginTop: 14, gap: 10 }}>
      <Label accessibilityRole="header" size={10} tone="muted">{title}</Label>
      {children}
    </View>
  )
}

/** A card whose children are ruled off from each other. */
export function RuledCard({ children, empty }: { children: React.ReactNode[]; empty?: string }) {
  return (
    <View style={s.card}>
      {children.length === 0 ? <T size={13} tone="muted" style={s.line}>{empty}</T>
        : children.map((child, i) => <View key={i} style={[s.line, i > 0 && s.rule]}>{child}</View>)}
    </View>
  )
}

export const StatusTag = ({ status }: { status: LeagueStatus }) => (
  <Badge size={8} kind={status === 'Active' ? 'lime' : status === 'Stalled' ? 'warning' : 'plain'}>{status}</Badge>
)

export function Cells({ cells }: { cells: { label: string; value: string | number }[] }) {
  return (
    <View style={{ flexDirection: 'row' }}>
      {cells.map(({ label, value }, i) => (
        <View key={label} style={[s.cell, i > 0 && { borderLeftWidth: 1, borderColor: color.borderSoft }]}>
          <Label size={8.5} track={0.12} numberOfLines={1}>{label}</Label>
          <T weight="mono" size={13} tone={value === '·' ? 'ghost' : 'text'} numberOfLines={1}>{String(value)}</T>
        </View>
      ))}
    </View>
  )
}

export const leagueCells = (l: PlatformLeague) => [
  { label: 'Members', value: l.members },
  { label: 'Players', value: l.players },
  { label: 'Results', value: l.results },
  { label: 'Active', value: l.last_activity ? formatDay(l.last_activity).slice(0, -5) : '·' },
]

const percent = (part: number, whole: number) => (whole > 0 ? Math.min(100, (part / whole) * 100) : 0)

export function Bar({ value, of, height = 10, tint = BAR }: { value: number; of: number; height?: number; tint?: string }) {
  return (
    <View style={{ flex: 1, height, borderRadius: height / 2, backgroundColor: color.borderSoft, overflow: 'hidden' }}>
      <View style={{ height, width: `${percent(value, of)}%`, borderRadius: height / 2, backgroundColor: tint }} />
    </View>
  )
}

export function ChartCard({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <View style={[s.card, { padding: 16 }]}>
      <T accessibilityRole="header" weight="heading" tone="text" size={15} style={{ letterSpacing: -0.3 }}>{title}</T>
      {hint ? <T size={12} tone="muted" style={{ marginTop: 4 }}>{hint}</T> : null}
      <View style={{ marginTop: 16 }}>{children}</View>
    </View>
  )
}

const shortDay = (d: UsageDay) => d.date.slice(0, 6)

/** One column per day, with the total and the busiest day called out. */
export function DailyChart({ days }: { days: UsageDay[] }) {
  const total = days.reduce((sum, d) => sum + d.people, 0)
  const busiest = days.reduce((a, b) => (b.people > a.people ? b : a))
  return (
    <View accessible accessibilityLabel={`Visits per day, ${shortDay(days[0])} to today. ${total} in all, most on ${shortDay(busiest)} with ${busiest.people}.`}>
      <Row gap={16} style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <T weight="heading" tone="text" size={40} style={{ letterSpacing: -1.4, lineHeight: 44 }}>{String(total)}</T>
        <T size={12} tone="muted" style={{ flexShrink: 1 }}>Busiest day: <T size={12} tone="text">{shortDay(busiest)}</T>{`, ${busiest.people}`}</T>
      </Row>
      <View style={s.columns}>
        {days.map((d) => (
          <View key={d.date} style={{ flex: 1, paddingHorizontal: '0.4%' }}>
            <View style={{ height: d.people === 0 ? 0 : Math.max(3, (d.people / busiest.people) * 92), borderTopLeftRadius: 3, borderTopRightRadius: 3, backgroundColor: BAR }} />
          </View>
        ))}
      </View>
      <Row style={{ justifyContent: 'space-between', marginTop: 8 }}><Label size={8.5}>{shortDay(days[0])}</Label><Label size={8.5}>Today</Label></Row>
    </View>
  )
}

/** Each step as a share of the people who took the first one. */
export function FunnelChart({ steps }: { steps: [string, number][] }) {
  const start = steps[0][1]
  return (
    <View style={{ gap: 14 }}>
      {steps.map(([label, count]) => (
        <View key={label} style={{ gap: 6 }}>
          <Row gap={12}>
            <T size={13} tone="text" style={{ flex: 1 }}>{label}</T>
            <T weight="mono" size={12} tone="text">{String(count)}</T>
            <T weight="mono" size={10} tone="muted" style={{ minWidth: 36, textAlign: 'right' }}>{start > 0 ? `${Math.round((count / start) * 100)}%` : ''}</T>
          </Row>
          <View style={{ flexDirection: 'row' }}><Bar value={count} of={start} /></View>
        </View>
      ))}
    </View>
  )
}

/** The line that gathers up everything too small to list. */
export const OTHER = 'Everything else'

/** Busiest first. Anything nobody did is named in one line rather than drawn as an empty bar. */
export function RankedChart({ items }: { items: [string, number][] }) {
  const used = items.filter(([, count]) => count > 0).sort((a, b) => Number(a[0] === OTHER) - Number(b[0] === OTHER) || b[1] - a[1])
  const unused = items.filter(([, count]) => count === 0).map(([label]) => label)
  const most = Math.max(...used.map(([, count]) => count))
  return (
    <View style={{ gap: 12 }}>
      {used.map(([label, count]) => (
        <Row key={label} gap={12}>
          <T size={13} tone="text" style={{ width: 140 }}>{label}</T>
          <Bar value={count} of={most} />
          <T weight="mono" size={12} tone="text" style={{ minWidth: 32, textAlign: 'right' }}>{String(count)}</T>
        </Row>
      ))}
      {unused.length > 0 && <T size={12} tone="muted" style={{ lineHeight: 18 }}>{`Nobody in this period: ${unused.join(' · ')}`}</T>}
    </View>
  )
}

/** One bar per row, divided between the groups in `splits`, longest bar for the largest row. */
export function SplitChart({ splits, rows }: { splits: { label: string; tint: string }[]; rows: [string, number[]][] }) {
  const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
  const largest = Math.max(...rows.map(([, values]) => sum(values)))
  return (
    <View style={{ gap: 12 }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 16, marginBottom: 4 }}>
        {splits.map((split) => (
          <Row key={split.label} gap={6}><View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: split.tint }} /><T size={12} tone="muted">{split.label}</T></Row>
        ))}
      </View>
      {rows.map(([label, values]) => (
        <Row key={label} gap={12}>
          <T size={13} tone="text" style={{ width: 72 }}>{label}</T>
          <View accessible accessibilityLabel={`${label}: ${splits.map((split, i) => `${split.label} ${values[i]}`).join(', ')}`} style={s.split}>
            {splits.map((split, i) => (values[i] > 0 ? <View key={split.label} style={{ width: `${percent(values[i], largest)}%`, backgroundColor: split.tint, borderRightWidth: 1, borderColor: color.surface }} /> : null))}
          </View>
          <T weight="mono" size={12} tone="text" style={{ minWidth: 32, textAlign: 'right' }}>{String(sum(values))}</T>
        </Row>
      ))}
    </View>
  )
}

const s = StyleSheet.create({
  tabs: { flexDirection: 'row', gap: 4, marginTop: 20, borderBottomWidth: 1, borderColor: color.borderSoft },
  tab: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 40, paddingHorizontal: 12, marginBottom: -1, borderBottomWidth: 2, borderColor: 'transparent' },
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  line: { paddingHorizontal: 16, paddingVertical: 10 },
  rule: { borderTopWidth: 1, borderColor: color.borderSoft },
  cell: { flex: 1, gap: 4, paddingHorizontal: 12, paddingVertical: 10 },
  columns: { height: 96, flexDirection: 'row', alignItems: 'flex-end', marginTop: 16, borderBottomWidth: 1, borderColor: color.borderStrong },
  split: { flex: 1, height: 14, flexDirection: 'row', borderRadius: 4, backgroundColor: color.borderSoft, overflow: 'hidden' },
})
