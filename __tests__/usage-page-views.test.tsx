/**
 * @jest-environment jsdom
 */
import { render } from '@testing-library/react'
import { useParams, usePathname } from 'next/navigation'
import { UsagePageViews } from '@/components/UsagePageViews'
import { trackPageView } from '@/lib/usage'

jest.mock('next/navigation', () => ({ useParams: jest.fn(), usePathname: jest.fn() }))
jest.mock('@/lib/usage', () => ({ trackPageView: jest.fn() }))

function visit(pathname: string, params: Record<string, string>) {
  ;(usePathname as jest.Mock).mockReturnValue(pathname)
  ;(useParams as jest.Mock).mockReturnValue(params)
}

beforeEach(() => jest.clearAllMocks())

it('counts a page once, and again after moving on', () => {
  visit('/guides', {})
  const { rerender } = render(<UsagePageViews />)
  rerender(<UsagePageViews />)
  visit('/team-picker', {})
  rerender(<UsagePageViews />)
  expect((trackPageView as jest.Mock).mock.calls).toEqual([['/guides', undefined], ['/team-picker', undefined]])
})

it('counts a league page once, with who is looking', () => {
  visit('/testy/results', { slug: 'testy' })
  render(<><UsagePageViews /><UsagePageViews audience="member" /></>)
  expect((trackPageView as jest.Mock).mock.calls).toEqual([['/testy/results', 'member']])
})

it('leaves the platform pages out', () => {
  visit('/platform', {})
  render(<UsagePageViews />)
  expect(trackPageView).not.toHaveBeenCalled()
})
