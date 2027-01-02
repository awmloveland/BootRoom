// A list to choose one thing from: a player, a member, a day.
import { useState } from 'react'
import { View } from 'react-native'
import { Avatar, Field, ListRow, Notice, Panel } from '~/ui'
import { Sheet } from '~/ui/Sheet'

export interface PickItem { value: string; label: string; sub?: string; left?: React.ReactNode; right?: React.ReactNode }

export function PickSheet({ title, meta, items, people, search = items.length > 10, empty, children, onPick, onClose }: {
  title: string; meta?: string; items: PickItem[]
  /** Show each one's initials. */
  people?: boolean
  search?: boolean; empty?: string; children?: React.ReactNode; onPick: (value: string) => void; onClose: () => void
}) {
  const [text, setText] = useState('')
  const query = text.trim().toLowerCase()
  const shown = items.filter((i) => i.label.toLowerCase().includes(query))
  return (
    <Sheet title={title} meta={meta} onClose={onClose}>
      {search && <Field placeholder="Search" value={text} onChangeText={setText} autoCorrect={false} />}
      {children}
      {shown.length > 0 ? (
        <Panel>
          {shown.map((i, at) => (
            <ListRow key={i.value} line={at > 0} title={i.label} sub={i.sub} right={i.right} chevron={!i.right} minHeight={54}
              left={i.left ?? (people ? <Avatar name={i.label} size={38} /> : undefined)} onPress={() => onPick(i.value)} />
          ))}
        </Panel>
      ) : !children && <View style={{ paddingVertical: 16 }}><Notice>{query ? 'Nobody matches that search.' : empty}</Notice></View>}
    </Sheet>
  )
}
