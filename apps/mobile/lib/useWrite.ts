import { useState } from 'react'
import { api, errorText } from './api'

/** Runs one write at a time and keeps what went wrong. `busy` names the write in flight. */
export function useWrite(after: () => unknown) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  async function write(name: string, path: string, method: string, body?: unknown): Promise<boolean> {
    setBusy(name)
    setError(null)
    try {
      await api(path, method, body)
      await after()
      return true
    } catch (err) {
      setError(errorText(err))
      return false
    } finally {
      setBusy(null)
    }
  }

  return { busy, error, setError, write }
}
