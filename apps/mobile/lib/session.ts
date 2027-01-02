import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import { loggedOut } from '~/lib/auth/faceId'
import { openHome } from '~/lib/lastLeague'
import { supabase } from '~/lib/supabase'
import { clearCache } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'

/** Leaves the last league behind too, so the next person here does not start in it. */
export async function signOut() {
  loggedOut()
  await supabase.auth.signOut()
  await clearCache()
  await AsyncStorage.removeItem('last-league')
}

/** Account pages close when nobody is signed in any more. */
export function useSignedInOnly() {
  const { loading, userId } = useAuth()
  useFocusEffect(useCallback(() => { if (!loading && !userId) openHome() }, [loading, userId]))
}
