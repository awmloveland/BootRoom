// The few moments the phone taps back. Each one means something, so leave it
// out of changing tabs, scrolling, opening pages and ordinary buttons.
// Phones without it, and people who have it turned off, feel nothing.
import * as Haptics from 'expo-haptics'

const quietly = (tap: Promise<void>) => { tap.catch(() => {}) }
const impact = (style: keyof typeof Haptics.ImpactFeedbackStyle) => () => quietly(Haptics.impactAsync(Haptics.ImpactFeedbackStyle[style]))

export const haptic = {
  /** One more thing picked: a player, the winning margin. */
  tick: () => quietly(Haptics.selectionAsync()),
  /** Two players swap, or a fact arrives at full time. */
  light: impact('Light'),
  /** Someone has paid. */
  crisp: impact('Rigid'),
  /** Enough players to make teams. */
  firm: impact('Medium'),
  /** Fair teams land, or a draw settles. */
  soft: impact('Soft'),
  /** A win lands. */
  heavy: impact('Heavy'),
  /** A quarter's champion appears. */
  champion: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)),
  /** A wrong code or a failed save. */
  error: () => quietly(Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error)),
}
