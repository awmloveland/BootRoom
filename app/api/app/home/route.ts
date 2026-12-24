import { requireUser } from '@/lib/apiAuth'
import { privateJson } from '@/lib/appApi'
import type { AppHome } from '@/lib/appTypes'
import { getLeagueCards, getMyLeagues } from '@/lib/homeData'
import { isPlatformAdmin } from '@/lib/platform'

/** GET: the signed-in home screen, as app/page.tsx shows it. */
export async function GET() {
  const gate = await requireUser()
  if ('response' in gate) return gate.response

  const { leagues, pending } = await getMyLeagues(gate.user.id)
  return privateJson<AppHome>({
    leagues: await getLeagueCards(leagues),
    pending,
    platformAdmin: isPlatformAdmin(gate.user.id),
  })
}
