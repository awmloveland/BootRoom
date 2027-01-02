// Every read and write goes to the website, with the session's access token.
// The website's checks, cache clearing and emails then apply to the app too.
import { SITE_URL } from './env'
import { haptic } from './haptics'
import { supabase } from './supabase'

export class ApiError extends Error {
  constructor(message: string, readonly status: number) {
    super(message)
  }
}

export async function api<T = unknown>(path: string, method = 'GET', body?: unknown): Promise<T> {
  const { data } = await supabase.auth.getSession()
  const headers: Record<string, string> = {}
  if (data.session) headers.Authorization = `Bearer ${data.session.access_token}`
  if (body !== undefined) headers['Content-Type'] = 'application/json'

  let res: Response
  try {
    res = await fetch(`${SITE_URL}${path}`, { method, headers, body: body === undefined ? undefined : JSON.stringify(body) })
  } catch {
    throw new ApiError('No connection. Check your signal and try again.', 0)
  }
  const json = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError((json as { error?: string } | null)?.error ?? 'Something went wrong. Try again.', res.status)
  return json as T
}

/** What to say when something someone did has failed, with a buzz so it is not missed. */
export function saveFailed(err: unknown): string {
  haptic.error()
  return errorText(err)
}

export function errorText(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong. Try again.'
}
