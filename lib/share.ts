// lib/share.ts
// Sending a share message, and asking the server for signed links to put in
// it. Kept apart from lib/shareText.ts, which only builds the words, because
// this file needs a browser and the iOS app has its own version.
import type { ShareLinkRequest } from './types'
import { track, type ShareKind } from './usage'

export type ShareOutcome = 'shared' | 'copied' | 'failed'

/**
 * Shares text via the native share sheet on small screens, otherwise copies
 * it to the clipboard. Mirrors the long-standing MatchCard behaviour:
 * share-sheet dismissal (AbortError) returns 'failed' with no clipboard
 * fallback — callers show no feedback; any other share failure falls back
 * to the clipboard. `kind` is what the usage counts call it.
 */
export async function shareOrCopy(text: string, kind: ShareKind): Promise<ShareOutcome> {
  const outcome = await sendText(text)
  if (outcome !== 'failed') track('shared', { kind })
  return outcome
}

async function sendText(text: string): Promise<ShareOutcome> {
  async function copy(): Promise<ShareOutcome> {
    try {
      await navigator.clipboard.writeText(text)
      return 'copied'
    } catch {
      return 'failed'
    }
  }

  if (navigator.share && window.innerWidth < 768) {
    try {
      await navigator.share({ text })
      return 'shared'
    } catch (err) {
      if (err instanceof DOMException && err.name !== 'AbortError') {
        return copy()
      }
      return 'failed'
    }
  }
  return copy()
}

async function postForShareUrl(path: string, body: unknown): Promise<string | null> {
  try {
    const res = await fetch(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify(body),
    })
    if (!res.ok) return null
    const json = (await res.json()) as { url?: unknown }
    return typeof json.url === 'string' ? json.url : null
  } catch {
    return null
  }
}

/**
 * Asks the server for a signed share link for a scheduled lineup. Null when
 * the server declines (feature off, not visible, not configured) or the
 * request fails; callers fall back to the plain league link.
 */
export function fetchLineupShareUrl(leagueId: string, weekId: string): Promise<string | null> {
  return postForShareUrl(`/api/league/${leagueId}/lineup-share`, { weekId })
}

/** Signed result or quarter link for something just saved in the browser. Null when declined or failed. */
export function fetchShareLink(leagueId: string, request: ShareLinkRequest): Promise<string | null> {
  return postForShareUrl(`/api/league/${leagueId}/share-link`, request)
}
