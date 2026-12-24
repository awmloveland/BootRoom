import { requirePlatformAdmin } from '@/lib/apiAuth'
import { privateJson } from '@/lib/appApi'
import type { PlatformOverview } from '@/lib/appTypes'
import { getPlatformOverview } from '@/lib/platformData'

/** GET: platform admins only, a 404 to everyone else. */
export async function GET() {
  const gate = await requirePlatformAdmin()
  if ('response' in gate) return gate.response
  return privateJson<PlatformOverview>(await getPlatformOverview())
}
