// One page of something done a step at a time: adding someone, entering a result.
import { View } from 'react-native'
import { Button, color, Label, Notice, Row } from '~/ui'
import { Page, type ScrollHandle } from '~/ui/Page'

export interface StepButton { title: string; disabled?: boolean; busy?: boolean; onPress: () => void }

export function StepPage({ title, kind, at, of, back, close, button, error, scrollRef, children }: {
  title: string
  /** What the steps are for, such as 'Guest' or 'Week 24'. */
  kind: string | null
  /** Leave out `at` and `of` for a page on its own. */
  at?: number; of?: number; back: () => void; close?: boolean; button?: StepButton; error?: string | null; scrollRef?: React.RefObject<ScrollHandle | null>; children: React.ReactNode
}) {
  return (
    <Page
      title={title}
      back={back}
      close={close}
      scrollRef={scrollRef}
      meta={<Label size={11}>{at ? `${kind ? `${kind} · step` : 'Step'} ${at} of ${of}` : kind}</Label>}
      footer={(button || error) && (
        <>
          <Notice tone="redLight">{error}</Notice>
          {button && <Button {...button} />}
        </>
      )}
      gap={18}
    >
      {at && of ? (
        <Row gap={5} accessible={false}>
          {Array.from({ length: of }, (_, i) => <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < at ? color.sky : color.border }} />)}
        </Row>
      ) : null}
      {children}
    </Page>
  )
}
