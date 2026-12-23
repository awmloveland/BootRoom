/** @jest-environment jsdom */
import { render, screen } from '@testing-library/react'
import { getAuthAndRole, getGameBySlug } from '@/lib/fetchers'
import { StartLeagueBanner } from '@/components/StartLeagueBanner'

jest.mock('@/lib/fetchers', () => ({ getGameBySlug: jest.fn(), getAuthAndRole: jest.fn() }))

async function renderAs(userRole: string | null, isAuthenticated: boolean) {
  ;(getGameBySlug as jest.Mock).mockResolvedValue({ id: 'league-1' })
  ;(getAuthAndRole as jest.Mock).mockResolvedValue({ user: null, userRole, isAuthenticated })
  render(<>{await StartLeagueBanner({ slug: 'the-boot-room' })}</>)
}

describe('StartLeagueBanner', () => {
  it.each([
    ['signed-out visitors', false],
    ['signed-in people outside the league', true],
  ])('invites %s to start a league', async (_who, isAuthenticated) => {
    await renderAs(null, isAuthenticated)
    expect(screen.getByRole('heading', { name: 'Run your own game?' })).toBeTruthy()
    expect(screen.getByRole('link', { name: 'Start a league' }).getAttribute('href')).toBe('/new')
  })

  it.each(['member', 'admin', 'creator'])('is hidden from a league %s', async (role) => {
    await renderAs(role, true)
    expect(screen.queryByRole('link', { name: 'Start a league' })).toBeNull()
  })

  it('renders nothing when the league does not exist', async () => {
    ;(getGameBySlug as jest.Mock).mockResolvedValue(null)
    expect(await StartLeagueBanner({ slug: 'nope' })).toBeNull()
  })
})
