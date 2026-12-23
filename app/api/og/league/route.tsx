import { leaguePageLabel } from '@/lib/metadata'
import { loadSharedLeague } from '@/lib/shareLinksServer'
import { canonicalImageRedirect, shareImageResponse } from '@/lib/ogImage'
import { LeagueImage } from '@/components/og/LeagueShareImage'

export const runtime = 'nodejs'

// The token never changes but the next game moves weekly.
const LEAGUE_CACHE_CONTROL = 'public, max-age=300, s-maxage=900'

/** GET ?t=<token>&page=<tab> — the link-preview image for a league link. `page` is optional. */
export async function GET(request: Request) {
  // An unknown page draws the same image as no page, so it is dropped too.
  const redirect = canonicalImageRedirect(request, ['t', 'page'], (key, value) => key !== 'page' || Boolean(leaguePageLabel(value)))
  if (redirect) return redirect
  const params = new URL(request.url).searchParams
  const pageLabel = leaguePageLabel(params.get('page'))
  return shareImageResponse(
    loadSharedLeague(params.get('t')).then((league) => (league ? <LeagueImage league={league} pageLabel={pageLabel} /> : null)),
    LEAGUE_CACHE_CONTROL
  )
}
