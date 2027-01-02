import { useFocusEffect } from 'expo-router'
import { useCallback } from 'react'
import { openHome } from '~/lib/lastLeague'
import { useAuth } from '~/providers/AuthProvider'
import { Start } from '~/ui/Start'

export default function Choose() {
  const { userId } = useAuth()
  // Logging in from here comes back signed in, and home knows which league to open.
  useFocusEffect(useCallback(() => { if (userId) openHome() }, [userId]))
  return <Start />
}
