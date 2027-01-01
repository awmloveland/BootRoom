// The league to open when the app starts: the one last looked at.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'

const KEY = 'last-league'

export const rememberLeague = (slug: string) => { AsyncStorage.setItem(KEY, slug).catch(() => {}) }
export const lastLeague = () => AsyncStorage.getItem(KEY).catch(() => null)

/** Opens a league as the app's first page, closing whatever was open over the last one. */
export function openLeague(slug: string) {
  if (router.canDismiss()) router.dismissAll()
  router.replace(`/${slug}/overview`)
}

/** Back to the start, which decides what to open for whoever is signed in now. */
export function openHome() {
  if (router.canDismiss()) router.dismissAll()
  router.replace('/')
}
