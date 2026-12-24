import { requirePlatformAdmin } from '@/lib/apiAuth'
import { notFoundJson, privateJson } from '@/lib/appApi'
import type { PlatformLeagueDetail } from '@/lib/appTypes'
import { getPlatformLeague } from '@/lib/platformData'

/** GET: platform admins only, a 404 to everyone else. */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requirePlatformAdmin()
  if ('response' in gate) return gate.response
  const detail = await getPlatformLeague((await params).id)
  return detail ? privateJson<PlatformLeagueDetail>(detail) : notFoundJson()
}
