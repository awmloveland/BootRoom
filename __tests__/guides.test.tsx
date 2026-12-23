/**
 * @jest-environment jsdom
 */
import { act, fireEvent, render, screen, within } from '@testing-library/react'
import sitemap from '@/app/sitemap'
import { GuideArticle } from '@/components/guides/GuideArticle'
import { GUIDES } from '@/components/guides/guides'
import { LandingHeader } from '@/components/landing/LandingHeader'

it.each(GUIDES)('links every section of $slug from its contents list', (guide) => {
  const { container } = render(<GuideArticle guide={guide} />)
  const links = within(screen.getByRole('navigation', { name: 'In this guide' })).getAllByRole('link')
  expect(links).toHaveLength(guide.sections.length)
  for (const link of links) {
    expect(container.querySelector(link.getAttribute('href')!)).toHaveTextContent(link.textContent!)
  }
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(guide.title)
  expect(container).not.toHaveTextContent('—')
})

it('lists the guides page and every guide in the sitemap', () => {
  const urls = sitemap().map((entry) => entry.url)
  expect(urls).toContain('https://craft-football.com/guides')
  for (const { slug } of GUIDES) expect(urls).toContain(`https://craft-football.com/guides/${slug}`)
})

it('copies a message and says so', async () => {
  const writeText = jest.fn().mockResolvedValue(undefined)
  Object.defineProperty(window.navigator, 'clipboard', { value: { writeText }, configurable: true })
  render(<GuideArticle guide={GUIDES[1]} />)
  const button = screen.getByRole('button', { name: 'Copy message: The private one' })
  await act(async () => { fireEvent.click(button) })
  expect(writeText).toHaveBeenCalledWith(expect.stringContaining('£21 in all'))
  expect(button).toHaveTextContent('Copied')
})

it('marks Guides as the current page only on the guides', () => {
  const { rerender } = render(<LandingHeader />)
  expect(screen.getByRole('link', { name: 'Guides' })).not.toHaveAttribute('aria-current')
  rerender(<LandingHeader page="guides" />)
  expect(screen.getByRole('link', { name: 'Guides' })).toHaveAttribute('aria-current', 'true')
})
