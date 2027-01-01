// Native versions of components/guides/ui, so the guides' text is written once.
import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { color, radius, Row, T } from '~/ui'

/** The website's article text colour, a little softer than body text elsewhere. */
const INK = '#b4c7de'

export const P = ({ children }: { children: ReactNode }) => <T size={17} style={{ color: INK, lineHeight: 28 }}>{children}</T>

export const Strong = ({ children }: { children: ReactNode }) => <T weight="medium" tone="text" size={17}>{children}</T>

export const Bullets = ({ items }: { items: ReactNode[] }) => (
  <View style={{ gap: 10 }}>
    {items.map((item, i) => (
      <Row key={i} gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={s.bullet} />
        <T size={17} style={{ flex: 1, color: INK, lineHeight: 28 }}>{item}</T>
      </Row>
    ))}
  </View>
)

export const Steps = ({ items }: { items: { title: string; body: string }[] }) => (
  <View style={{ gap: 18 }}>
    {items.map((item, i) => (
      <Row key={item.title} gap={16} style={{ alignItems: 'flex-start' }}>
        <View style={s.number}><T weight="heading" tone="skyLight" size={16} maxFontSizeMultiplier={1.3}>{String(i + 1)}</T></View>
        <View style={{ flex: 1, gap: 2, paddingTop: 5 }}>
          <T weight="heading" tone="text" size={18} style={{ lineHeight: 24 }}>{item.title}</T>
          <T size={16} style={{ color: INK, lineHeight: 26 }}>{item.body}</T>
        </View>
      </Row>
    ))}
  </View>
)

/** The first column names each row. */
export const DataTable = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <View style={s.card}>
    <Row gap={12} style={[s.cells, { backgroundColor: color.surface2, alignItems: 'flex-end' }]}>
      {head.map((cell) => <T key={cell} weight="medium" tone="muted" style={s.cell}>{cell}</T>)}
    </Row>
    {rows.map(([name, ...cells]) => (
      <Row key={name} gap={12} style={[s.cells, s.rule, { alignItems: 'flex-start' }]}>
        <T weight="medium" tone="text" style={s.cell}>{name}</T>
        {cells.map((cell, i) => <T key={i} style={[s.cell, { color: INK }]}>{cell}</T>)}
      </Row>
    ))}
  </View>
)

/** How the people behind Craft Football run their own weekly game. */
export const OurGame = ({ children }: { children: ReactNode }) => (
  <View style={s.ours}>
    <T weight="heading" tone="skyLight" size={16}>How our own game does it</T>
    <T size={16} style={{ lineHeight: 26 }}>{children}</T>
  </View>
)

const WEEK = [
  { day: 'Thu', title: 'Put up a poll', body: 'In, out or maybe. Do it the day after the last game, while people are still talking about it.' },
  { day: 'Mon', title: 'Cut-off, 6pm', body: 'Count the yes replies. Nobody gets a place by default.' },
  { day: 'Tue', title: 'Fill the gaps', body: 'Go down the reserve list in order.' },
  { day: 'Wed', title: 'Share the teams', body: 'Send them at lunchtime, with the time and place.' },
]

export const WeekPlan = () => (
  <View style={s.card}>
    {WEEK.map((w, i) => (
      <Row key={w.day} gap={16} style={[{ alignItems: 'flex-start', paddingHorizontal: 16, paddingVertical: 18 }, i > 0 && s.rule]}>
        <T weight="heading" tone="skyLight" size={20} style={{ minWidth: 50 }}>{w.day}</T>
        <View style={{ flex: 1, gap: 3 }}>
          <T weight="heading" tone="text" size={18}>{w.title}</T>
          <T size={15} tone="muted" style={{ lineHeight: 24 }}>{w.body}</T>
        </View>
      </Row>
    ))}
  </View>
)

export const WeekPicture = () => (
  <Row gap={6}>
    {WEEK.map(({ day }) => (
      <View key={day} style={[s.day, day === 'Wed' && { borderColor: color.sky, backgroundColor: 'rgba(8,47,73,.75)' }]}><T weight="heading" size={16}>{day}</T></View>
    ))}
  </Row>
)

const TABS = [
  { name: 'Dylan, 3 games', amount: '£21' },
  { name: 'Leon, with a guest', amount: '£14' },
  { name: 'Priya', amount: 'Paid' },
]

export const MoneyPicture = () => (
  <View style={{ gap: 8 }}>
    {TABS.map(({ name, amount }) => (
      <Row key={name} style={{ justifyContent: 'space-between' }}>
        <T weight="medium" tone="text3">{name}</T>
        <T weight="mono" tone={amount === 'Paid' ? 'lime' : 'red'}>{amount}</T>
      </Row>
    ))}
  </View>
)

const s = StyleSheet.create({
  bullet: { width: 6, height: 6, borderRadius: 3, backgroundColor: INK, marginTop: 11, marginLeft: 4 },
  number: { width: 34, height: 34, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface2 },
  card: { marginVertical: 8, borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  rule: { borderTopWidth: 1, borderColor: color.borderSoft },
  cells: { paddingHorizontal: 12, paddingVertical: 12 },
  cell: { flex: 1, lineHeight: 21 },
  ours: { marginVertical: 8, gap: 6, borderWidth: 1, borderColor: color.borderActive, borderRadius: radius.card, backgroundColor: color.surface3, paddingHorizontal: 20, paddingVertical: 18 },
  day: { flex: 1, alignItems: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: radius.control, backgroundColor: color.surface, paddingVertical: 12 },
})
