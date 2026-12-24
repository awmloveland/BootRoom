/**
 * @jest-environment jsdom
 */
import { render, screen, within } from '@testing-library/react'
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

const row = (name: string) => within(screen.getByRole('row', { name: new RegExp(`^${name}`) })).getAllByRole('cell').map((c) => c.textContent)

it('shows the sign-up steps, league tabs and actions', async () => {
  fetchMock.mockResolvedValue({
    ok: true,
    json: async () => ({
      results: [
        ['$pageview', '/new', '', '', 4, 12],
        ['code_requested', '/new', '', 'sign up', 2, 6],
        ['code_requested', '/new', '', 'sign in', 1, 2],
        ['code_requested', '/[league]/results', 'visitor', 'sign in', 5, 9],
        ['$pageview', '/[league]/results', 'member', '', 7, 20],
        ['$pageview', '/[league]/results', 'visitor', '', 3, 5],
        ['shared', '/[league]/results', 'member', 'result', 1, 3],
      ],
    }),
  })
  render(await UsageSummary())
  expect(row('Opened league setup')).toEqual(['4', '12'])
  expect(row('Asked for a code')).toEqual(['3', '8'])
  expect(row('Results')).toEqual(['5', '20', '0'])
  expect(row('Shared a result')).toEqual(['1', '3'])
  expect(screen.getByRole('link', { name: /Explore in PostHog/ })).toHaveAttribute('href', 'https://eu.posthog.com/project/42')
  expect(fetchMock.mock.calls[0][0]).toBe('https://eu.posthog.com/api/projects/42/query/')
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
