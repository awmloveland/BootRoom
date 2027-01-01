// What someone pasted to join a league: an invite, or a link to the league's own page.
import { SITE_URL } from '~/lib/env'

export type Pasted = { kind: 'invite'; token: string } | { kind: 'league'; slug: string } | null

const NOT_LEAGUES = new Set(['invite', 'sign-in', 'settings', 'guides', 'new', 'team-picker', 'privacy', 'platform', 'api', 'support', 'contact', 'results', 'app'])

/** Finds the link inside a whole message, so copying the message works too. */
export function readPasted(text: string): Pasted {
  const token = text.match(/(?:token=|^\s*)([0-9a-f]{64})(?![0-9a-f])/i)?.[1]
  if (token) return { kind: 'invite', token: token.toLowerCase() }
  const host = new URL(SITE_URL).host.replace(/\./g, '\\.')
  const slug = text.match(new RegExp(`(?:^|[\\s/.])${host}/([a-z0-9-]+)`, 'i'))?.[1]?.toLowerCase()
  return slug && !NOT_LEAGUES.has(slug) ? { kind: 'league', slug } : null
}
