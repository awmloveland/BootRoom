// A panel that slides up over the screen, for forms and pickers. Drag it down,
// tap outside it or press its button to close it.
import { useEffect, useMemo, useRef } from 'react'
import {
  Animated, Easing, KeyboardAvoidingView, Modal, PanResponder, Platform, Pressable, ScrollView, StyleSheet, useAnimatedValue, useWindowDimensions, View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { H, Row, T } from '~/ui'
import { RoundButton } from './Page'
import { color, radius } from './theme'

interface PanelProps { title: string; meta?: React.ReactNode; left?: React.ReactNode; onClose: () => void; children: React.ReactNode; closeButton?: boolean }

/** The panel and the dimmed page behind it, for a Modal or a see-through route. */
export function SheetPanel({ title, meta, left, onClose, children, closeButton = true }: PanelProps) {
  const insets = useSafeAreaInsets()
  const { height } = useWindowDimensions()
  const open = useAnimatedValue(0)
  const drag = useAnimatedValue(0)
  const closing = useRef(false)
  const done = useRef(onClose)
  done.current = onClose

  useEffect(() => {
    Animated.timing(open, { toValue: 1, duration: 320, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start()
  }, [open])

  const { close, pan } = useMemo(() => {
    const shut = () => {
      if (closing.current) return
      closing.current = true
      Animated.timing(open, { toValue: 0, duration: 200, easing: Easing.in(Easing.quad), useNativeDriver: true }).start(() => {
        done.current()
        // Still here: the page kept it open, so bring it back.
        closing.current = false
      })
    }
    return {
      close: shut,
      pan: PanResponder.create({
        onMoveShouldSetPanResponder: (_e, g) => g.dy > 6 && g.dy > Math.abs(g.dx),
        onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
        onPanResponderRelease: (_e, g) => {
          if (g.dy > 110 || g.vy > 0.9) shut()
          else Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0 }).start()
        },
        onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
      }),
    }
  }, [open, drag])

  return (
    <View style={{ flex: 1 }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(3,7,16,.66)', opacity: open }]}>
        <Pressable accessibilityLabel="Close" style={{ flex: 1 }} onPress={close} />
      </Animated.View>
      <KeyboardAvoidingView pointerEvents="box-none" behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Animated.View
          accessibilityViewIsModal
          style={[s.panel, { maxHeight: height - insets.top - 12, transform: [{ translateY: Animated.add(drag, open.interpolate({ inputRange: [0, 1], outputRange: [height, 0] })) }] }]}
        >
          <View {...pan.panHandlers}>
            <View style={s.grabber} />
            <Row gap={13} style={s.head}>
              {left}
              <View style={{ flex: 1, gap: 4 }}>
                <H size={25} maxFontSizeMultiplier={1.3}>{title}</H>
                {typeof meta === 'string' ? <T size={15} tone="muted">{meta}</T> : meta}
              </View>
              {closeButton && <RoundButton icon="x" label="Close" onPress={close} />}
            </Row>
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" alwaysBounceVertical={false} style={{ flexGrow: 0 }} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: Math.max(insets.bottom, 12) + 14, gap: 14 }}>
            {children}
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </View>
  )
}

/** `cover` fills the screen in place of the panel, so one Modal can go from a form to what came of it. */
export function Sheet({ visible = true, cover, ...panel }: PanelProps & { visible?: boolean; cover?: React.ReactNode }) {
  return (
    <Modal visible={visible} transparent statusBarTranslucent navigationBarTranslucent animationType="none" onRequestClose={panel.onClose}>
      {cover ?? <SheetPanel {...panel} />}
    </Modal>
  )
}

/** A whole page over the one below, such as picking teams. */
export function FullScreen({ children, onClose }: { children: React.ReactNode; onClose: () => void }) {
  return (
    <Modal visible animationType="slide" presentationStyle="fullScreen" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      {children}
    </Modal>
  )
}

const s = StyleSheet.create({
  panel: { backgroundColor: color.surface, borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderTopWidth: 1, borderColor: color.borderStrong, overflow: 'hidden' },
  grabber: { alignSelf: 'center', width: 36, height: 5, borderRadius: 3, marginTop: 8, backgroundColor: 'rgba(235,235,245,.3)' },
  head: { paddingHorizontal: 20, paddingTop: 16, alignItems: 'flex-start' },
})
