import { dbErrorResponse, requireUser } from '@/lib/apiAuth'
import { appleKeyConfig, revokeAppleAccess } from '@/lib/appleRevoke'
import { createServiceClient } from '@/lib/supabase/service'
import { NextResponse } from 'next/server'

/**
 * DELETE — the signed-in caller's own account. Deleting the auth user
 * cascades to their profile, memberships, join requests and player claims.
 * (profiles has no delete policy, so the caller's own client cannot remove
 * the row; the cascade is what does.)
 *
 * The iOS app also sends `appleAuthorizationCode` for accounts that use Sign
 * in with Apple, so Apple's access is revoked first. If that fails the account
 * is kept and the caller can try again.
 */
export async function DELETE(request?: Request) {
  const gate = await requireUser()
  if ('response' in gate) return gate.response

  const service = createServiceClient()
  const body = await request?.json().catch(() => null)
  const code = typeof body?.appleAuthorizationCode === 'string' ? body.appleAuthorizationCode : null
  if (code) {
    try {
      const config = appleKeyConfig()
      if (!config) throw new Error('Apple key is not configured')
      const { data } = await service.auth.admin.getUserById(gate.user.id)
      const apple = data.user?.identities?.find((i) => i.provider === 'apple')
      const subject = apple?.identity_data?.sub
      if (typeof subject !== 'string') throw new Error('No Apple identity on this account')
      await revokeAppleAccess(code, subject, config)
    } catch (err) {
      console.error('[account] apple revoke failed', err)
      return NextResponse.json({ error: 'Apple could not remove access. Try again.' }, { status: 502 })
    }
  }

  const { error } = await service.auth.admin.deleteUser(gate.user.id)
  if (error) return dbErrorResponse(error, 'Could not delete your account. Try again.')

  return NextResponse.json({ ok: true })
}
