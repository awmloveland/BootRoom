// State that survives the app closing, for half-finished forms.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { useCallback, useEffect, useState } from 'react'

const read = async <T>(key: string, fallback: T): Promise<T> =>
  JSON.parse((await AsyncStorage.getItem(key)) ?? 'null') ?? fallback

export const saveDraft = (key: string, value: unknown) => AsyncStorage.setItem(key, JSON.stringify(value))

export function useDraft<T>(key: string, initial: T): [T, (value: T) => void, () => Promise<void>] {
  const [value, setValue] = useState(initial)
  useEffect(() => {
    read(key, initial).then(setValue).catch(() => {})
  }, [key])
  const update = useCallback((next: T) => {
    setValue(next)
    saveDraft(key, next).catch(() => {})
  }, [key])
  return [value, update, () => AsyncStorage.removeItem(key)]
}

/** The team picker's players, waiting to start a league's roster. */
export const SQUAD_KEY = 'draft:squad'
export interface Squad { text: string; marks: Record<string, { strength?: 'below' | 'average' | 'above'; mentality?: 'balanced' | 'attacking' | 'defensive' | 'goalkeeper' }> }
export const NO_SQUAD: Squad = { text: '', marks: {} }
