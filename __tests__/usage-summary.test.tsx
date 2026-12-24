/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { UsageSummary } from '@/components/platform/UsageSummary'

const fetchMock = jest.fn()
beforeEach(() => {
  fetchMock.mockReset()
  global.fetch = fetchMock
  AbortSignal.timeout ??= () => new AbortController().signal
  process.env.POSTHOG_PROJECT_ID = '42'
  process.env.POSTHOG_READ_KEY = 'phx_secret'
})
afterAll(() => {
  delete process.env.POSTHOG_PROJECT_ID
  delete process.env.POSTHOG_READ_KEY
})

const item = (name: string) => screen.getByText(name).closest('li')!.textContent

const COUNTS = [
  ['$pageview', '/new', '', '', 4, 12],
  ['code_requested', '/new', '', 'sign up', 2, 6],
  ['code_requested', '/new', '', 'sign in', 1, 3],
  ['code_requested', '/[league]/results', 'visitor', 'sign in', 5, 9],
  ['$pageview', '/[league]/results', 'member', '', 7, 20],
  ['$pageview', '/[league]/results', 'visitor', '', 3, 5],
  ['match_opened', '/[league]/results', 'member', '', 2, 8],
  ['shared', '/[league]/results', 'member', 'result', 0, 3],
]

function answer(counts: unknown[], daily: unknown[]) {
  fetchMock.mockImplementation(async (_url, init) => ({
    ok: true,
    json: async () => ({ results: JSON.parse(init.body).name === 'platform usage by day' ? daily : counts }),
  }))
}

describe('with visits', () => {
  beforeEach(() => jest.useFakeTimers({ now: new Date('2026-12-24T23:30:00Z') }))
  afterEach(() => jest.useRealTimers())

  it('charts visits, sign-up steps, league tabs and actions for 30 days, then for 7', async () => {
    answer(COUNTS, [['2026-11-25', 2], ['2026-12-23', 9], ['2026-12-24', 4]])
    render(await UsageSummary())
    expect(screen.getByRole('img', { name: 'Visits per day, 25 Nov to 24 Dec. 15 in all, most on 23 Dec with 9.' })).toBeInTheDocument()
    expect(item('Opened league setup')).toBe('Opened league setup12100%')
    expect(item('Asked for a code')).toBe('Asked for a code975%')
    expect(screen.getByRole('img', { name: 'Results: Visitors 5, Members 20, Admins 0' })).toBeInTheDocument()
    expect(item('Opened a match')).toBe('Opened a match8')
    expect(item('Shared a result')).toBe('Shared a result3')

    fireEvent.click(screen.getByRole('button', { name: '7 days' }))
    expect(screen.getByRole('img', { name: 'Visits per day, 18 Dec to 24 Dec. 13 in all, most on 23 Dec with 9.' })).toBeInTheDocument()
    expect(item('Opened league setup')).toBe('Opened league setup4100%')
    expect(screen.getByText(/^Nobody in this period: Shared a result/)).toBeInTheDocument()

    expect(screen.getByRole('link', { name: /Explore in PostHog/ })).toHaveAttribute('href', 'https://eu.posthog.com/project/42')
    expect(fetchMock.mock.calls[0][0]).toBe('https://eu.posthog.com/api/projects/42/query/')
  })
})

it('says so when nobody has visited', async () => {
  answer([], [])
  render(await UsageSummary())
  expect(screen.getByText('No visits recorded in this period.')).toBeInTheDocument()
})

it('says so when PostHog does not answer', async () => {
  jest.spyOn(console, 'error').mockImplementation(() => {})
  fetchMock.mockResolvedValue({ ok: false, status: 429 })
  render(await UsageSummary())
  expect(screen.getByText(/Could not load the usage counts/)).toBeInTheDocument()
})

it('says what to set before it is connected, and asks PostHog nothing', async () => {
  delete process.env.POSTHOG_READ_KEY
  render(await UsageSummary())
  expect(screen.getByText(/not connected yet/)).toBeInTheDocument()
  expect(fetchMock).not.toHaveBeenCalled()
})
