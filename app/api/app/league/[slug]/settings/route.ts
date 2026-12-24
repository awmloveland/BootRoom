import { requireLeagueAdmin } from '@/lib/apiAuth'
import { notFoundJson, privateJson } from '@/lib/appApi'
import type { AppLeagueSettings } from '@/lib/appTypes'
import { getAllPlayerClaims, getGameBySlug, getLeagueMembers, getPendingJoinRequests, getRosterPlayers } from '@/lib/fetchers'

/** GET: admin-only. The lists behind the league's settings screens. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const game = await getGameBySlug((await params).slug)
  if (!game) return notFoundJson()
  const gate = await requireLeagueAdmin(game.id)
  if ('response' in gate) return gate.response

  const [members, roster, requests, claims] = await Promise.all([
    getLeagueMembers(game.id),
    getRosterPlayers(game.id),
    getPendingJoinRequests(game.id),
    getAllPlayerClaims(game.id),
  ])
  return privateJson<AppLeagueSettings>({ members, roster, requests, claims: claims.filter((c) => c.status === 'pending') })
}
