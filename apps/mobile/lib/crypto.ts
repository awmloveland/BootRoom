// React Native has no global `crypto`, which the website's lib/ uses to pick a
// league's address (slugCode in lib/utils.ts). Imported first by the root layout.
import { getRandomValues } from 'expo-crypto'

if (typeof globalThis.crypto === 'undefined') {
  Object.defineProperty(globalThis, 'crypto', { value: { getRandomValues }, configurable: true })
}
