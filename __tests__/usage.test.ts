/**
 * @jest-environment jsdom
 */
import type { CaptureResult } from 'posthog-js'
import { withoutQuery } from '@/components/VisitorCounts'
import { cleanUsageEvent, setUsageOptOut, usagePage } from '@/lib/usage'

jest.mock('@vercel/analytics/next', () => ({ Analytics: () => null }))

const event = (properties: Record<string, unknown>) => ({ uuid: '1', event: '$pageview', properties }) as CaptureResult

beforeEach(() => localStorage.clear())

describe('usagePage', () => {
  it.each([
    ['/thursday-fives-k7x/results', true, '/[league]/results'],
    ['/new/thursday-fives-k7x/players', false, '/new/[league]/players'],
    ['/new/name', false, '/new/name'],
    ['/new', false, '/new'],
    ['/guides/fair-teams', false, '/guides/fair-teams'],
  ])('counts %s without the league', (path, inLeague, page) => {
    expect(usagePage(path, inLeague)).toBe(page)
  })
})

describe('cleanUsageEvent', () => {
  it('drops the page title and the query and hash of every address', () => {
    const sent = cleanUsageEvent({
      ...event({
        title: 'Results · Thursday Fives',
        $current_url: 'https://craft-football.com/testy/results?s=signed#week-3',
        $referrer: 'https://craft-football.com/invite?token=secret',
        $browser: 'Safari',
        count: 3,
      }),
      $set_once: { $initial_current_url: 'https://craft-football.com/invite?token=secret' },
    })
    expect(sent?.properties).toEqual({
      $current_url: 'https://craft-football.com/testy/results',
      $referrer: 'https://craft-football.com/invite',
      $browser: 'Safari',
      count: 3,
    })
    expect(JSON.stringify(sent)).not.toContain('secret')
  })
})

it('sends nothing to PostHog or Vercel once a visitor opts out, until they opt back in', () => {
  const vercel = { type: 'pageview', url: 'https://craft-football.com/guides' } as const
  setUsageOptOut(true)
  expect(cleanUsageEvent(event({}))).toBeNull()
  expect(withoutQuery(vercel)).toBeNull()
  setUsageOptOut(false)
  expect(cleanUsageEvent(event({}))).not.toBeNull()
  expect(withoutQuery(vercel)).toEqual(vercel)
})
