import { requireUser } from '@/lib/apiAuth'
import { notFoundJson, privateJson } from '@/lib/appApi'
import type { AccountData } from '@/lib/appTypes'
import { getAccountData } from '@/lib/fetchers'

/** GET: the caller's own account, leagues and player claims. */
export async function GET() {
  const gate = await requireUser()
  if ('response' in gate) return gate.response
  const account = await getAccountData()
  return account ? privateJson<AccountData>(account) : notFoundJson()
}
