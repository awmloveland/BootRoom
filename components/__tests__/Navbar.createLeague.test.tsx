/**
 * @jest-environment jsdom
 */
import '@testing-library/jest-dom'
import { fireEvent, render, screen } from '@testing-library/react'
import { Navbar } from '@/components/ui/navbar'
import type { NavSession } from '@/lib/types'

let mockPathname = '/tuesday'
jest.mock('next/navigation', () => ({
  usePathname: () => mockPathname,
  useParams: () => ({ slug: mockPathname.split('/')[1] }),
  useRouter: () => ({ refresh: jest.fn() }),
}))

const league = (slug: string, name: string) => ({ slug, name, role: 'member' as const })
const session = (leagues: NavSession['leagues']): NavSession => ({
  userId: 'u1',
  email: null,
  displayName: 'Jamie Stroud',
  leagues,
  platformAdmin: false,
})

// jsdom applies no breakpoints, so the desktop and phone bars both render.
const createLinks = () => screen.queryAllByRole('link', { name: 'Create league' })

beforeEach(() => {
  mockPathname = '/tuesday'
})

describe('Navbar create league button', () => {
  it.each([
    ['signed out', <Navbar key="a" session={null} />],
    ['while the session resolves', <Navbar key="b" session={null} pending />],
    ['signed in with no league', <Navbar key="c" session={session([])} />],
    ['signed in with a league', <Navbar key="d" session={session([league('tuesday', 'Tuesday')])} />],
  ])('links to /new in both bars %s', (_, navbar) => {
    render(navbar)
    expect(createLinks()).toHaveLength(2)
    createLinks().forEach((link) => expect(link).toHaveAttribute('href', '/new'))
  })

  it('shortens the phone label beside the league switcher', () => {
    render(<Navbar session={session([league('tuesday', 'Tuesday'), league('sunday', 'Sunday')])} />)
    expect(createLinks().map((link) => link.textContent)).toEqual(['Create league', 'Create'])
  })

  it('is no longer in the account menu', async () => {
    render(<Navbar session={session([league('tuesday', 'Tuesday')])} />)
    fireEvent.keyDown(screen.getAllByRole('button', { name: 'Account menu for Jamie Stroud' })[0], { key: 'Enter' })
    expect(await screen.findByRole('menuitem', { name: 'Account Settings' })).toBeInTheDocument()
    expect(screen.queryByRole('menuitem', { name: /create/i })).not.toBeInTheDocument()
  })

  it('is hidden on the sign-in page', () => {
    mockPathname = '/sign-in'
    render(<Navbar session={null} />)
    expect(createLinks()).toHaveLength(0)
  })
})
