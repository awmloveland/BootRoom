/**
 * @jest-environment jsdom
 */
import { fireEvent, render, screen } from '@testing-library/react'
import { Hero } from '@/components/landing/Hero'
import { FaqAccordion } from '@/components/landing/FaqAccordion'
import { LandingFooter } from '@/components/landing/LandingFooter'

it('sends visitors to league creation, not a waitlist', () => {
  const { container } = render(<Hero />)
  expect(screen.getByRole('link', { name: 'Start your league' })).toHaveAttribute('href', '/new')
  expect(container.querySelector('a[href="#waitlist"]')).toBeNull()
})

it('says anyone can start a league, not that they must wait for an invite', () => {
  const { container } = render(
    <>
      <Hero />
      <FaqAccordion />
      <LandingFooter />
    </>
  )
  for (const q of screen.getAllByRole('button', { expanded: false })) fireEvent.click(q)
  expect(container).not.toHaveTextContent(/private beta|invite-only|register/i)
})
