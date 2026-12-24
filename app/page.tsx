// app/page.tsx
export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import { getUser } from '@/lib/fetchers'
import { getLeagueCards, getMyLeagues } from '@/lib/homeData'
import { redirect } from 'next/navigation'
import { cookies, headers } from 'next/headers'
import { LandingPage } from '@/components/landing/LandingPage'
import { LeagueList } from '@/components/LeagueList'
import { leagueLandingPath, VIEWPORT_COOKIE } from '@/lib/utils'

// Signed-in visitors with several leagues see their league list; everyone
// else gets the landing page (or is redirected), titled for search results.
export async function generateMetadata(): Promise<Metadata> {
  if (await getUser()) return { title: 'Your leagues' }
  return {
    title: { absolute: 'Craft Football: 5-a-side team picker, stats and league tables' },
    description:
      'Run your weekly 5, 6 or 7-a-side game in one place. Pick fair teams, record results, track player stats and league tables, and see who still owes for the pitch.',
    alternates: { canonical: '/' },
  }
}

/** Tells Google the site's name, which it shows above the page title in results. */
const SITE_JSON_LD = JSON.stringify({
  '@context': 'https://schema.org',
  '@type': 'WebSite',
  name: 'Craft Football',
  url: 'https://craft-football.com/',
})

export default async function HomePage() {
  const user = await getUser()

  if (user) {
    const { leagues, pending } = await getMyLeagues(user.id)

    // Go straight to the league's landing tab rather than via /[slug], which
    // would cost another server redirect before the tab skeleton can show.
    const userAgent = (await headers()).get('user-agent')
    const viewport = (await cookies()).get(VIEWPORT_COOKIE)?.value
    const href = (slug: string) => leagueLandingPath(slug, userAgent, viewport)
    if (leagues.length === 1) redirect(href(leagues[0].slug))

    const cards = await getLeagueCards(leagues)
    return (
      <LeagueList
        leagues={cards.map((card) => ({ ...card, href: href(card.slug) }))}
        pending={pending.map((league) => ({ ...league, href: href(league.slug) }))}
      />
    )
  }

  // Unauthenticated: marketing landing page
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: SITE_JSON_LD }} />
      <LandingPage />
    </>
  )
}
