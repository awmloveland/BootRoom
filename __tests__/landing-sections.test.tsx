/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { LandingPage } from '@/components/landing/LandingPage'
import { FeesSection } from '@/components/landing/FeesSection'
import { SeasonsSection } from '@/components/landing/SeasonsSection'

jest.mock('@/components/AuthDialog', () => ({
  AuthDialog: ({ trigger }: { trigger: (open: () => void) => React.ReactNode }) => trigger(() => {}),
}))

it('only links to sections that exist on the page', () => {
  const { container } = render(<LandingPage />)
  const anchors = [...container.querySelectorAll('a[href^="#"]')]
  expect(anchors.length).toBeGreaterThan(0)
  for (const a of anchors) expect(container.querySelector(a.getAttribute('href')!)).not.toBeNull()
})

it('takes a payment off the total and out of the shared message', () => {
  const { container } = render(<FeesSection />)
  expect(screen.getByText('Owed by 4 players')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Mark paid: Dylan Carter' }))
  expect(screen.getByText('Owed by 3 players')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: 'Share breakdown' }))
  expect(container).toHaveTextContent('Total outstanding · £24')
  expect(container).not.toHaveTextContent('Dylan Carter')
})

it("shows the chosen quarter's champion", () => {
  render(<SeasonsSection />)
  expect(screen.getByText('Champion of the Year')).toBeInTheDocument()
  fireEvent.click(screen.getByRole('button', { name: /^Q3/ }))
  expect(screen.getByText('Q3 2025 champion')).toBeInTheDocument()
  expect(screen.getByRole('button', { name: /^Q3/ })).toHaveAttribute('aria-pressed', 'true')
})
