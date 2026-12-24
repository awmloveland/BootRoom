import type { MetadataRoute } from 'next'
import { GUIDES } from '@/components/guides/guides'

/** The site's own public pages. League pages are left out on purpose: they name real players. */
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: 'https://craft-football.com/' },
    { url: 'https://craft-football.com/new' },
    { url: 'https://craft-football.com/guides' },
    ...GUIDES.map(({ slug }) => ({ url: `https://craft-football.com/guides/${slug}` })),
    { url: 'https://craft-football.com/team-picker' },
    { url: 'https://craft-football.com/privacy' },
    { url: 'https://craft-football.com/support' },
  ]
}
