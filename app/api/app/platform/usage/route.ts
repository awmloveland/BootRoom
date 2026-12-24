import { requirePlatformAdmin } from '@/lib/apiAuth'
import { privateJson } from '@/lib/appApi'
import { getUsage } from '@/lib/usageSummary'

/** GET: platform admins only, a 404 to everyone else. */
export async function GET() {
  const gate = await requirePlatformAdmin()
  if ('response' in gate) return gate.response
  return privateJson(await getUsage())
}
