import { Platform, StyleSheet, View } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { Frost } from '~/ui/Page'

/** The bars that float over a page. See-through: what scrolls beneath shows, blurred, with light along the top edge.
 *  `strong` lets less through, for a bar with small words over a busy list. */
export function Glass({ radius, strong }: { radius: number; strong?: boolean }) {
  return (
    <View pointerEvents="none" style={[s.glass, strong && s.strong, { borderRadius: radius }]}>
      <Frost intensity={30} />
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
        <Defs>
          <LinearGradient id="sheen" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor="#fff" stopOpacity={0.1} />
            <Stop offset="1" stopColor="#fff" stopOpacity={0.03} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#sheen)" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, { borderRadius: radius, boxShadow: 'inset 0 1px 0 rgba(255,255,255,.13)' }]} />
    </View>
  )
}

const s = StyleSheet.create({
  /** Android has no blur, so its bars are nearly solid. */
  glass: { ...StyleSheet.absoluteFill, overflow: 'hidden', backgroundColor: Platform.OS === 'android' ? 'rgba(22,33,52,.96)' : 'rgba(22,33,52,.2)' },
  strong: Platform.OS === 'android' ? {} : { backgroundColor: 'rgba(14,24,40,.72)' },
})
