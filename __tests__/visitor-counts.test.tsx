import vercelConfig from '@/vercel.json'
import { VisitorCounts, withoutQuery } from '@/components/VisitorCounts'

describe('withoutQuery', () => {
  it.each([
    ['https://craft-football.com/invite?token=secret', 'https://craft-football.com/invite'],
    ['https://craft-football.com/testy/results?s=signed#week-3', 'https://craft-football.com/testy/results'],
    ['https://craft-football.com/guides', 'https://craft-football.com/guides'],
  ])('counts %s as %s', (url, counted) => {
    expect(withoutQuery({ type: 'pageview', url })).toEqual({ type: 'pageview', url: counted })
  })
})

describe('VisitorCounts', () => {
  it('loads nothing outside the live site', () => {
    expect(VisitorCounts()).toBeNull()
  })
})

describe('m.craft-football.com', () => {
  // On Vercel '/:path*' did not match the home page, so it has its own redirect.
  it.each([
    ['/', 'https://craft-football.com/'],
    ['/:path*', 'https://craft-football.com/:path*'],
  ])('redirects %s to the main site', (source, destination) => {
    expect(vercelConfig.redirects).toContainEqual({
      source,
      has: [{ type: 'host', value: 'm.craft-football.com' }],
      destination,
      permanent: true,
    })
  })
})
