// Native versions of components/guides/ui, so the guides' text is written once.
import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Card, Label, Row, T } from '~/ui'

export const P = ({ children }: { children: ReactNode }) => <T size={16} style={{ lineHeight: 25 }}>{children}</T>

export const Strong = ({ children }: { children: ReactNode }) => <T weight="bold" tone="text" size={16}>{children}</T>

export const Bullets = ({ items }: { items: ReactNode[] }) => (
  <View style={{ gap: 8 }}>
    {items.map((item, i) => (
      <Row key={i} style={{ alignItems: 'flex-start' }}>
        <T tone="sky">•</T>
        <T size={16} style={{ flex: 1, lineHeight: 24 }}>{item}</T>
      </Row>
    ))}
  </View>
)

export const Steps = ({ items }: { items: { title: string; body: string }[] }) => (
  <View style={{ gap: 14 }}>
    {items.map((item, i) => (
      <Row key={item.title} style={{ alignItems: 'flex-start' }} gap={12}>
        <T weight="mono" tone="sky" size={16}>{String(i + 1)}</T>
        <View style={{ flex: 1 }}>
          <T weight="bold" tone="text" size={16}>{item.title}</T>
          <T style={{ lineHeight: 22 }}>{item.body}</T>
        </View>
      </Row>
    ))}
  </View>
)

export const DataTable = ({ head, rows }: { head: string[]; rows: string[][] }) => (
  <Card>
    <Row>{head.map((cell) => <View key={cell} style={{ flex: 1 }}><Label>{cell}</Label></View>)}</Row>
    {rows.map(([name, ...cells]) => (
      <Row key={name} style={{ alignItems: 'flex-start' }}>
        <T weight="bold" style={{ flex: 1 }}>{name}</T>
        {cells.map((cell, i) => <T key={i} style={{ flex: 1 }}>{cell}</T>)}
      </Row>
    ))}
  </Card>
)

export const OurGame = ({ children }: { children: ReactNode }) => (
  <Card>
    <T weight="bold" tone="sky">How our own game does it</T>
    <T style={{ lineHeight: 23 }}>{children}</T>
  </Card>
)

const WEEK = [
  { day: 'Thu', title: 'Put up a poll', body: 'In, out or maybe. Do it the day after the last game, while people are still talking about it.' },
  { day: 'Mon', title: 'Cut-off, 6pm', body: 'Count the yes replies. Nobody gets a place by default.' },
  { day: 'Tue', title: 'Fill the gaps', body: 'Go down the reserve list in order.' },
  { day: 'Wed', title: 'Share the teams', body: 'Send them at lunchtime, with the time and place.' },
]

export const WeekPlan = () => (
  <Card>
    {WEEK.map((w) => (
      <Row key={w.day} style={{ alignItems: 'flex-start' }} gap={12}>
        <T weight="mono" tone="sky" style={{ width: 36 }}>{w.day}</T>
        <View style={{ flex: 1 }}>
          <T weight="bold" tone="text">{w.title}</T>
          <T tone="muted">{w.body}</T>
        </View>
      </Row>
    ))}
  </Card>
)

// The website's card illustrations are not shown in the app.
export const WeekPicture = () => null
export const MoneyPicture = () => null
