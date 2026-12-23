import type { MetadataRoute } from 'next'

// Everything is crawlable, /api included: link preview images live at /api/og.
// Pages that should stay out of search results say so in their own metadata.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/' },
    sitemap: 'https://craft-football.com/sitemap.xml',
  }
}
