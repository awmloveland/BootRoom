// The league to open when the app starts: the one last looked at.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { router } from 'expo-router'
import { shouldOffer } from '~/lib/auth/faceId'
import { supabase } from '~/lib/supabase'

const KEY = 'last-league'

export const rememberLeague = (slug: string) => { AsyncStorage.setItem(KEY, slug).catch(() => {}) }
export const lastLeague = () => AsyncStorage.getItem(KEY).catch(() => null)

/** Opens a league as the app's first page, closing whatever was open over the last one. */
export function openLeague(slug: string) {
  if (router.canDismiss()) router.dismissAll()
  router.replace(`/${slug}/overview`)
}

/** A league they have just started or joined, with the Face ID offer over it for someone who has not had it. */
export async function openNewLeague(slug: string) {
  openLeague(slug)
  const { data } = await supabase.auth.getSession()
  if (data.session && await shouldOffer(data.session.user.id)) router.push('/face-id')
}

/** Back to the start, which decides what to open for whoever is signed in now. */
export function openHome() {
  if (router.canDismiss()) router.dismissAll()
  router.replace('/')
}
