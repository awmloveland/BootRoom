import AsyncStorage from '@react-native-async-storage/async-storage'
import { useFocusEffect } from 'expo-router'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '~/providers/AuthProvider'
import { api, errorText } from './api'

const PREFIX = 'cache:'

/** Forget everything read, so the next person on this phone sees none of it. */
export async function clearCache(): Promise<void> {
  const keys = await AsyncStorage.getAllKeys()
  await AsyncStorage.multiRemove(keys.filter((k) => k.startsWith(PREFIX)))
}

/**
 * A screen's data: the last copy at once (so it works with no signal), then a
 * fresh one, again each time the screen comes back and on pull-to-refresh.
 */
export function useApi<T>(path: string | null) {
  const { userId } = useAuth()
  const key = `${PREFIX}${userId ?? 'visitor'}:${path}`
  const [state, setState] = useState<{ key: string; data: T | null; error: string | null }>({ key, data: null, error: null })
  const [refreshing, setRefreshing] = useState(false)
  const latest = useRef(key)
  latest.current = key

  const load = useCallback(async () => {
    if (!path) return
    try {
      const data = await api<T>(path)
      if (latest.current !== key) return
      setState({ key, data, error: null })
      AsyncStorage.setItem(key, JSON.stringify(data)).catch(() => {})
    } catch (err) {
      if (latest.current !== key) return
      setState((s) => ({ key, data: s.key === key ? s.data : null, error: errorText(err) }))
    }
  }, [path, key])

  useEffect(() => {
    AsyncStorage.getItem(key)
      .then((saved) => {
        if (saved && latest.current === key) {
          setState((s) => (s.key === key && s.data ? s : { key, data: JSON.parse(saved) as T, error: null }))
        }
      })
      .catch(() => {})
  }, [key])

  useFocusEffect(useCallback(() => { load() }, [load]))

  const refresh = useCallback(async () => {
    setRefreshing(true)
    await load()
    setRefreshing(false)
  }, [load])

  const current = state.key === key ? state : { data: null, error: null }
  return { data: current.data, error: current.error, refreshing, refresh, reload: load }
}
