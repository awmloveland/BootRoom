// lib/usage.ts
// Usage counts, sent to PostHog in its cookieless mode: nothing is stored in
// the browser, and PostHog tells visitors apart with a code that changes every
// day. Events go to /ingest/e on this site, which proxy.ts passes on without
// the visitor's cookies. Never put a name, an email or a league's name in an event.
import type { CaptureResult, PostHog } from 'posthog-js'
import type { VisibilityTier } from '@/lib/roles'

export type UsageEvent =
  | 'code_requested'
  | 'code_entered'
  | 'code_rejected'
  | 'league_created'
  | 'players_added'
  | 'past_results_added'
  | 'past_results_skipped'
  | 'join_requested'
  | 'match_opened'
  | 'result_recorded'
  | 'shared'
  | 'teams_picked'
  | 'picker_players_saved'

/** What was shared, sent as `kind` on a `shared` event. */
export type ShareKind = 'result' | 'lineup' | 'table' | 'league link' | 'picker teams'

const OPT_OUT_KEY = 'usage-opt-out'

/** True when this browser has asked not to be counted. */
export function isUsageOptedOut(): boolean {
  try {
    return localStorage.getItem(OPT_OUT_KEY) !== null
  } catch {
    return false
  }
}

/** Leaves this browser out of the counts, or back in. False when the browser would not save the choice. */
export function setUsageOptOut(optOut: boolean): boolean {
  try {
    if (optOut) localStorage.setItem(OPT_OUT_KEY, '1')
    else localStorage.removeItem(OPT_OUT_KEY)
    return true
  } catch {
    return false
  }
}

const LEAGUE_SETUP = /^\/new\/[^/]+\/[^/]+$/

/** The page as counted, with a league's address replaced: '/[league]/results'. */
export function usagePage(pathname: string, inLeague: boolean): string {
  if (inLeague) return pathname.replace(/^\/[^/]+/, '/[league]')
  if (LEAGUE_SETUP.test(pathname)) return pathname.replace(/^\/new\/[^/]+/, '/new/[league]')
  return pathname
}

/**
 * The last word on what leaves the browser. Drops the page title, which names
 * the league, and the query and hash of every address: invite tokens and the
 * player names in share links live there.
 */
export function cleanUsageEvent(event: CaptureResult | null): CaptureResult | null {
  if (!event || isUsageOptedOut()) return null
  const properties = Object.fromEntries(
    Object.entries(event.properties)
      .filter(([key]) => key !== 'title')
      .map(([key, value]) => [key, typeof value === 'string' && /^https?:/.test(value) ? value.split(/[?#]/)[0] : value]),
  )
  return { ...event, properties, $set: undefined, $set_once: undefined }
}

let client: Promise<PostHog | null> | null = null

/** Loads PostHog the first time something is counted, so no page waits for it. */
function load(): Promise<PostHog | null> {
  const key = process.env.NEXT_PUBLIC_POSTHOG_KEY
  if (!key || process.env.NODE_ENV !== 'production') return Promise.resolve(null)
  client ??= import('posthog-js/dist/module.slim.no-external')
    .then(({ default: posthog }) => {
      posthog.init(key, {
        api_host: '/ingest',
        ui_host: 'https://eu.posthog.com',
        // Next redirects addresses that end in a slash, which would lose the event.
        rewriteRequestPath: (url) => {
          url.pathname = url.pathname.replace(/\/$/, '')
          return url
        },
        cookieless_mode: 'always',
        person_profiles: 'never',
        before_send: cleanUsageEvent,
        // Page views are sent by UsagePageViews, which knows who is looking.
        capture_pageview: false,
        capture_pageleave: true,
        // Everything that would read the page itself, where player names are.
        autocapture: false,
        rageclick: false,
        capture_heatmaps: false,
        capture_dead_clicks: false,
        capture_performance: false,
        capture_exceptions: false,
        disable_session_recording: true,
        disable_surveys: true,
        advanced_disable_flags: true,
        disable_external_dependency_loading: true,
      })
      return posthog as unknown as PostHog
    })
    // Blocked or offline: go uncounted.
    .catch(() => null)
  return client
}

// Where the visitor is, added to every event.
let page: string | undefined
let audience: 'visitor' | 'member' | 'admin' | undefined

function send(event: string, properties: Record<string, string | number | undefined>) {
  if (typeof window === 'undefined' || isUsageOptedOut()) return
  void load().then((posthog) => posthog?.capture(event, properties))
}

/** Counts something a visitor did. Does nothing on the server, in development or for a visitor who opted out. */
export function track(event: UsageEvent, properties: { kind?: string; count?: number } = {}) {
  send(event, { page, audience, ...properties })
}

/** Counts a page view, with the page before it. `viewer` is set on league pages only. */
export function trackPageView(pathname: string, viewer?: VisibilityTier) {
  const from = page
  page = usagePage(pathname, viewer !== undefined)
  audience = viewer === 'public' ? 'visitor' : viewer
  send('$pageview', { page, audience, from })
}
