// The website's centred dialog: a dimmed screen behind a card with a title band,
// a scrolling body and right-aligned actions.
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native'
import { cardShadow, color, Icon, Label, radius, Row, T } from '~/ui'

export function Dialog({ title, meta, onClose, children, footer, busy, band = true }: {
  title: string; meta?: string; onClose: () => void; children?: React.ReactNode
  /** Buttons, shown right-aligned in a bar under the body. */
  footer?: React.ReactNode
  /** Blocks closing while a save is in flight. */
  busy?: boolean
  /** False for short questions, which have no title band or close button. */
  band?: boolean
}) {
  const close = () => { if (!busy) onClose() }
  const heading = <T accessibilityRole="header" weight="heading" tone="text" size={16} style={{ letterSpacing: -0.32 }}>{title}</T>
  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={close}>
      <KeyboardAvoidingView style={s.screen} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <Pressable style={s.backdrop} accessibilityRole="button" accessibilityLabel="Close" onPress={close} />
        <View accessibilityViewIsModal style={s.card}>
          {band && (
            <Row style={s.head} gap={12}>
              <View style={{ flex: 1, gap: 4 }}>
                {heading}
                {meta ? <Label weight="monoRegular" size={9.5} track={0.14}>{meta}</Label> : null}
              </View>
              <Pressable accessibilityRole="button" accessibilityLabel="Close" disabled={busy} onPress={close} hitSlop={12} style={s.close}>
                <Icon name="x" size={16} stroke={2.2} />
              </Pressable>
            </Row>
          )}
          <ScrollView style={{ flexGrow: 0, flexShrink: 1 }} contentContainerStyle={s.body} keyboardShouldPersistTaps="handled">
            {!band && heading}
            {children}
          </ScrollView>
          {footer ? <Row style={[s.foot, !band && s.plainFoot]}>{footer}</Row> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  )
}

const s = StyleSheet.create({
  screen: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 48 },
  backdrop: { position: 'absolute', top: 0, bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(3,7,16,.8)' },
  card: { width: '100%', maxWidth: 468, maxHeight: '100%', borderWidth: 1, borderColor: color.border, borderRadius: radius.dialog, backgroundColor: color.surface, overflow: 'hidden', boxShadow: cardShadow },
  head: { paddingHorizontal: 20, paddingVertical: 14, backgroundColor: color.surface2, borderBottomWidth: 1, borderColor: color.border },
  close: { width: 28, height: 28, alignItems: 'center', justifyContent: 'center' },
  body: { paddingHorizontal: 20, paddingVertical: 18, gap: 16 },
  foot: { justifyContent: 'flex-end', flexWrap: 'wrap', paddingHorizontal: 20, paddingVertical: 14, backgroundColor: color.surface2, borderTopWidth: 1, borderColor: color.border },
  plainFoot: { paddingTop: 2, paddingBottom: 20, backgroundColor: 'transparent', borderTopWidth: 0 },
})
