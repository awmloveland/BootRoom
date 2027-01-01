import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Button, color, radius, Row, T } from '~/ui'

/** A ready-written group chat message with a copy button. */
export function CopyMessage({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    await Clipboard.setStringAsync(text)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <View style={s.card}>
      <Row gap={12} style={s.head}>
        <T weight="heading" size={15} tone="text" style={{ flex: 1 }}>{title}</T>
        <Button kind="outline" title={copied ? 'Copied' : 'Copy'} label={copied ? 'Copied' : `Copy message: ${title}`} style={{ minHeight: 44, minWidth: 84 }} onPress={copy} />
      </Row>
      <T size={16} style={{ padding: 18, lineHeight: 26 }}>{text}</T>
    </View>
  )
}

const s = StyleSheet.create({
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  head: { borderBottomWidth: 1, borderColor: color.border, backgroundColor: color.surface2, paddingHorizontal: 18, paddingVertical: 11 },
})
