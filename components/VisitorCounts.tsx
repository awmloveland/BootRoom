'use client'

import { Analytics, type BeforeSendEvent } from '@vercel/analytics/next'

/**
 * Drops the query and hash from a page address before it is counted: invite
 * tokens, sign-in codes and the player names in share links all live there.
 */
export function withoutQuery(event: BeforeSendEvent): BeforeSendEvent {
  return { ...event, url: event.url.split(/[?#]/)[0] }
}

/** Counts page views in Vercel Web Analytics, without cookies. Live site only. */
export function VisitorCounts() {
  if (process.env.NODE_ENV !== 'production') return null
  return <Analytics beforeSend={withoutQuery} />
}
