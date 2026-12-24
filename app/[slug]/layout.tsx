import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { headers } from 'next/headers'
import { getGameBySlug, getGame, getAuthAndRole } from '@/lib/fetchers'
import { resolveVisibilityTier } from '@/lib/roles'
import { UsagePageViews } from '@/components/UsagePageViews'

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

interface Props {
  children: React.ReactNode
  params: Promise<{ slug: string }>
}

// League pages name real players, so they are open to anyone with the link but
// stay out of search results. Every tab inherits this. Do not block them in
// robots.ts instead: Google has to read the page to see it.
export const metadata: Metadata = { robots: { index: false } }

export default async function LeagueLayout({ children, params }: Props) {
  const { slug } = await params
  // Resolve slug → game (includes UUID). Warm shared fetchers without awaiting them.
  // Pages call these same cached functions — no extra DB queries.
  // A failed read is left for the page to rethrow: thrown here it would skip
  // this segment's error.tsx, which only wraps what the layout renders.
  const game = await getGameBySlug(slug).catch(() => undefined)
  if (game === undefined) return <>{children}</>
  if (!game) {
    // Old URLs used /{uuid}/subpath — detect UUID in slug position and redirect,
    // preserving the sub-path (results, players, settings, etc.).
    if (UUID_RE.test(slug)) {
      const gameById = await getGame(slug)
      if (gameById?.slug) {
        const headersList = await headers()
        const pathname = headersList.get('x-pathname') ?? `/${slug}/results`
        redirect(pathname.replace(slug, gameById.slug))
      }
    }
    notFound()
  }

  // Warm the per-request cache without blocking. React cache() memoises the
  // in-flight promise, so the page's own calls join these rather than
  // re-fetching, and the layout renders as soon as the slug resolves — which
  // is what lets each tab's loading.tsx appear promptly.
  void getAuthAndRole(game.id)

  return (
    <>
      {children}
      <Suspense fallback={null}>
        <LeagueUsage leagueId={game.id} />
      </Suspense>
    </>
  )
}

/** Counts league page views by who is looking: visitor, member or admin. */
async function LeagueUsage({ leagueId }: { leagueId: string }) {
  // Counting must never break the page: a failed read goes uncounted.
  const viewer = await getAuthAndRole(leagueId).catch(() => null)
  return viewer && <UsagePageViews audience={resolveVisibilityTier(viewer.userRole)} />
}
