// Every page: a title level with the round buttons, which shrinks into the
// middle as the page moves, and content that blurs and fades away beneath it.
import { BlurView } from 'expo-blur'
import { router, useScrollToTop } from 'expo-router'
import { useRef, useState } from 'react'
import {
  Animated, Easing, KeyboardAvoidingView, Platform, Pressable, RefreshControl, StyleSheet, useAnimatedValue, useWindowDimensions, View,
  type NativeScrollEvent, type NativeSyntheticEvent, type ScrollViewInstance,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { H, Icon, type IconName, Row, T } from '~/ui'
import { DotField } from './Glow'
import { color } from './theme'

export type ScrollHandle = ScrollViewInstance

const BUTTON = 44
const LARGE = 27
const SMALL = 17
const SHRUNK = SMALL / LARGE
/** How far the page moves while a top level title shrinks. */
const TRAVEL = 56
const TABS = 47

/** An ease in and out between two scroll positions, in steps the native driver can follow. */
function glide(y: Animated.Value, from: number, to: number, out: [number, number]) {
  const steps = [0, 0.2, 0.4, 0.6, 0.8, 1]
  return y.interpolate({
    inputRange: steps.map((p) => from + (to - from) * p),
    outputRange: steps.map((p) => out[0] + (out[1] - out[0]) * p * p * (3 - 2 * p)),
    extrapolate: 'clamp',
  })
}

/** Where a page's content begins, for the pages that lay themselves out. */
export function useHeaderTop(): number {
  return useSafeAreaInsets().top + (Platform.OS === 'ios' ? 3 : 8)
}

/** Blurred glass where the phone has it, a deeper tint where it does not. */
export function Frost({ intensity = 24 }: { intensity?: number }) {
  return Platform.OS === 'android' ? null : <BlurView tint="dark" intensity={intensity} style={StyleSheet.absoluteFill} />
}

/** The round glass button of every header. With `text` it widens to hold a word beside its icon. */
export function RoundButton({ icon, initials, text, label, badge = 0, onPress }: { icon?: IconName; initials?: string; text?: string; label: string; badge?: number; onPress: () => void }) {
  return (
    <View>
      <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} hitSlop={4} style={({ pressed }) => [s.round, text ? s.pill : null, pressed && { opacity: 0.7 }]}>
        <View style={s.roundGlass}><Frost /></View>
        {icon ? <View><Icon name={icon} size={20} tint="#fff" stroke={2.2} /></View> : <T weight="mono" size={14} maxFontSizeMultiplier={1} style={{ color: '#fff' }}>{initials}</T>}
        {text ? <T weight="medium" size={16} maxFontSizeMultiplier={1.1} style={{ color: '#fff' }}>{text}</T> : null}
      </Pressable>
      {badge > 0 && <View pointerEvents="none" style={s.badge}><T weight="mono" size={11.5} tone="skyInk" maxFontSizeMultiplier={1}>{badge > 9 ? '9+' : badge}</T></View>}
    </View>
  )
}

export interface PageProps {
  title: string
  /** A line of its own under a title that sits below a back button. */
  meta?: React.ReactNode
  /** Beside a title that sits below a back button, such as a player's initials. */
  lead?: React.ReactNode
  children: React.ReactNode
  /** Shows a back button. Main pages never have one. */
  back?: boolean | (() => void)
  /** A close button in place of the back arrow, for pages that open over others. */
  close?: boolean
  /** With a back button: the title beside it rather than underneath. */
  level?: boolean
  onTitle?: () => void
  titleLabel?: string
  /** One element of round buttons and how many it holds. */
  right?: React.ReactNode
  rightCount?: number
  /** In place of `rightCount`, when `right` is a button with a word on it. */
  rightWidth?: number
  /** A Tabs row, which stays in sight as the page moves. */
  tabs?: React.ReactNode
  refreshing?: boolean
  onRefresh?: () => void
  /** Room at the end, for what floats over the bottom of the page. */
  clearance?: number
  footer?: React.ReactNode
  /** Floats over the end of the page, which scrolls beneath it: how much room it takes. */
  floating?: { bar: React.ReactNode; height: number }
  gap?: number
  scrollRef?: React.RefObject<ScrollHandle | null>
}

export function Page({
  title, meta, lead, children, back, close, level, onTitle, titleLabel, right, rightCount = 0, rightWidth, tabs, refreshing, onRefresh, clearance, footer, floating, gap = 14, scrollRef,
}: PageProps) {
  const insets = useSafeAreaInsets()
  const { width, fontScale } = useWindowDimensions()
  const own = useRef<ScrollHandle>(null)
  const scroll = scrollRef ?? own
  const y = useAnimatedValue(0)
  const [titleWidth, setTitleWidth] = useState(0)
  const [moved, setMoved] = useState(false)
  useScrollToTop(scroll)

  const top = useHeaderTop()
  const floatBottom = Math.max(insets.bottom - 4, 12)
  const leading = !!back || !!close
  /** The title sits under the button, scrolls away, and a small one takes its place. */
  const under = leading && !level
  const left = leading ? 16 + BUTTON + 13 : 16
  const rightRoom = rightWidth ? rightWidth + 24 : rightCount ? rightCount * (BUTTON + 8) - 8 + 24 : 16
  // A title that sits under the button is only ever seen here at its small size.
  const room = (width - left - rightRoom) / (under ? SHRUNK : 1)
  const shown = Math.min(titleWidth, room)
  // Centred, unless it is so long that it would run under the buttons.
  const shift = Math.max(Math.min(width / 2 - (shown * SHRUNK) / 2, width - rightRoom - shown * SHRUNK) - left, 0)

  const pinned = top + BUTTON + 2
  const titleHeight = Math.ceil(34 * Math.max(1, Math.min(fontScale, 1.3))) + (meta ? 21 : 0)
  const natural = under ? top + BUTTON + 12 + titleHeight + 10 : top + BUTTON + 10
  const contentTop = tabs ? natural + TABS + 14 : under ? top + BUTTON + 12 : top + BUTTON + 16
  const gone = 12 + 34 + 8

  const onScroll = Animated.event<NativeScrollEvent>([{ nativeEvent: { contentOffset: { y } } }], {
    useNativeDriver: Platform.OS !== 'web',
    listener: (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      const now = e.nativeEvent.contentOffset.y > 1
      if (now !== moved) setMoved(now)
    },
  })

  const edge = y.interpolate({ inputRange: [0, under ? 40 : 24], outputRange: [0, 1], extrapolate: 'clamp' })
  const edgeHeight = tabs ? pinned + TABS : top + BUTTON + 30
  const titleStyle = under
    ? { opacity: glide(y, gone * 0.55, gone, [0, 1]), transform: [{ translateX: shift }, { translateY: glide(y, gone * 0.55, gone, [9, 0]) }, { scale: SHRUNK }] }
    : { transform: [{ translateX: glide(y, 0, TRAVEL, [0, shift]) }, { scale: glide(y, 0, TRAVEL, [1, SHRUNK]) }] }

  const heading = (
    <H size={LARGE} numberOfLines={1} header={!under} maxFontSizeMultiplier={1.2} style={{ lineHeight: 34, flexShrink: 1 }}>{title}</H>
  )

  return (
    <KeyboardAvoidingView style={s.fill} behavior="padding">
      <Animated.ScrollView
        ref={scroll}
        style={s.fill}
        onScroll={onScroll}
        scrollEventThrottle={16}
        contentInsetAdjustmentBehavior="never"
        scrollIndicatorInsets={{ top: top + BUTTON - insets.top }}
        contentContainerStyle={{ paddingTop: contentTop, paddingHorizontal: 16, paddingBottom: footer ? 16 : floating ? floatBottom + floating.height + 20 : clearance ?? insets.bottom + 24, gap }}
        keyboardShouldPersistTaps="handled"
        refreshControl={onRefresh ? (
          <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} progressViewOffset={top + BUTTON} tintColor={color.sky} colors={[color.sky]} progressBackgroundColor={color.surface2} />
        ) : undefined}
      >
        <DotField />
        {under && (
          <Animated.View style={[{ opacity: y.interpolate({ inputRange: [gone * 0.1, gone * 0.5], outputRange: [1, 0], extrapolate: 'clamp' }) }, tabs ? { position: 'absolute', left: 16, right: 16, top: top + BUTTON + 12 } : null]}>
            <Row gap={13}>
              {lead}
              <H size={LARGE} maxFontSizeMultiplier={1.3} numberOfLines={tabs ? 1 : 2} style={{ lineHeight: 34, flexShrink: 1 }}>{title}</H>
            </Row>
            {meta ? <View style={{ marginTop: 3 }}>{meta}</View> : null}
          </Animated.View>
        )}
        {children}
      </Animated.ScrollView>

      <Animated.View pointerEvents="none" style={[s.edge, { height: edgeHeight, opacity: edge }]}>
        {moved && (tabs ? <Frost intensity={40} /> : <>{[1, 0.82, 0.66].map((part) => (
          <View key={part} style={{ position: 'absolute', top: 0, left: 0, right: 0, height: edgeHeight * part, overflow: 'hidden' }}><Frost intensity={9} /></View>
        ))}</>)}
        {tabs ? <View style={[StyleSheet.absoluteFill, { backgroundColor: color.bg, opacity: Platform.OS === 'android' ? 0.97 : 0.74 }]} /> : <Fade height={edgeHeight} from={0.94} hold={0.45} />}
      </Animated.View>

      {tabs && (
        <Animated.View style={[s.pinned, { transform: [{ translateY: y.interpolate({ inputRange: [0, natural - pinned], outputRange: [natural, pinned], extrapolateLeft: 'extend', extrapolateRight: 'clamp' }) }] }]}>
          {tabs}
        </Animated.View>
      )}

      <View pointerEvents="box-none" style={[s.bar, { top }]}>
        {leading && (
          <View style={s.leading}>
            <RoundButton icon={close ? 'x' : 'chevron-left'} label={close ? 'Close' : 'Back'} onPress={typeof back === 'function' ? back : goBack} />
          </View>
        )}
        <Animated.View
          pointerEvents={onTitle ? 'box-none' : 'none'}
          accessibilityElementsHidden={under}
          importantForAccessibility={under ? 'no-hide-descendants' : 'auto'}
          onLayout={(e) => setTitleWidth(e.nativeEvent.layout.width)}
          style={[s.title, { left, maxWidth: room }, titleStyle]}
        >
          {onTitle ? (
            <Pressable accessibilityRole="button" accessibilityLabel={titleLabel} onPress={onTitle} hitSlop={{ top: 5, bottom: 5 }} style={s.titleButton}>
              {heading}
              <Icon name="chevron-down" size={17} tint={color.muted} stroke={2.2} />
            </Pressable>
          ) : heading}
        </Animated.View>
        {right ? <View style={s.trailing}>{right}</View> : null}
      </View>

      {floating && (
        <View pointerEvents="box-none" style={[s.floating, { paddingBottom: floatBottom }]}>
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0 }}><Fade up height={floatBottom + floating.height + 46} from={0.65} /></View>
          {floating.bar}
        </View>
      )}
      {footer ? <View style={[s.footer, { paddingBottom: Math.max(insets.bottom, 12) + 4 }]}>{footer}</View> : null}
    </KeyboardAvoidingView>
  )
}

/** Back to where the page was opened from, or home when a link opened it. */
export function goBack() {
  if (router.canGoBack()) router.back()
  else router.replace('/')
}

/** Navy that thins out to nothing, downwards or (with `up`) upwards. */
export function Fade({ height, from = 1, hold = 0, up }: { height: number; from?: number; hold?: number; up?: boolean }) {
  const ease = Easing.inOut(Easing.quad)
  const stops = [0, 0.25, 0.5, 0.75, 1]
  return (
    <Svg width="100%" height={height} style={up ? { transform: [{ scaleY: -1 }] } : undefined}>
      <Defs>
        <LinearGradient id="edge" x1="0" y1="0" x2="0" y2="1">
          {[[0, 1], ...stops.map((p) => [hold + (1 - hold) * p, 1 - ease(p)])].map(([at, part], i) => (
            <Stop key={i} offset={String(at)} stopColor={color.bg} stopOpacity={from * part} />
          ))}
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill="url(#edge)" />
    </Svg>
  )
}

const s = StyleSheet.create({
  fill: { flex: 1, backgroundColor: color.bg },
  bar: { position: 'absolute', left: 0, right: 0, height: BUTTON },
  leading: { position: 'absolute', left: 16, top: 0 },
  trailing: { position: 'absolute', right: 16, top: 0, flexDirection: 'row', gap: 8 },
  title: { position: 'absolute', top: 0, height: BUTTON, justifyContent: 'center', transformOrigin: 'left center' },
  titleButton: { flexDirection: 'row', alignItems: 'center', gap: 5, height: BUTTON },
  edge: { position: 'absolute', top: 0, left: 0, right: 0, overflow: 'hidden' },
  pinned: { position: 'absolute', top: 0, left: 0, right: 0, height: TABS },
  round: { width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: 'center', justifyContent: 'center', boxShadow: '0 6px 16px rgba(0,0,0,.25)' },
  pill: { width: 'auto', flexDirection: 'row', gap: 8, paddingLeft: 14, paddingRight: 17 },
  roundGlass: { ...StyleSheet.absoluteFill, borderRadius: BUTTON / 2, overflow: 'hidden', borderWidth: 0.5, borderColor: color.glassLine, backgroundColor: Platform.OS === 'android' ? '#242a38' : color.glass },
  badge: { position: 'absolute', top: -5, right: -5, minWidth: 20, height: 20, borderRadius: 10, paddingHorizontal: 5, backgroundColor: color.red, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: 16, paddingTop: 10, gap: 8 },
  floating: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 16 },
})
