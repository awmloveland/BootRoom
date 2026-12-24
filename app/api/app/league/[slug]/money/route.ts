import { requireLeagueAdmin } from '@/lib/apiAuth'
import { notFoundJson, privateJson } from '@/lib/appApi'
import type { AppLeagueMoney } from '@/lib/appTypes'
import { getFeeRows } from '@/lib/feesServer'
import { getGameBySlug } from '@/lib/fetchers'

/** GET: admin-only. The league's fee, week overrides and payments; the app does the sums with lib/fees.ts. */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const game = await getGameBySlug((await params).slug)
  if (!game) return notFoundJson()
  const gate = await requireLeagueAdmin(game.id)
  if ('response' in gate) return gate.response

  return privateJson<AppLeagueMoney>(await getFeeRows(game.id))
}
