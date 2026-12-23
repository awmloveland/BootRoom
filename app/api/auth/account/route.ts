import { dbErrorResponse, requireUser } from '@/lib/apiAuth'
import { createServiceClient } from '@/lib/supabase/service'
import { NextResponse } from 'next/server'

/**
 * DELETE — the signed-in caller's own account. Deleting the auth user
 * cascades to their profile, memberships, join requests and player claims.
 * (profiles has no delete policy, so the caller's own client cannot remove
 * the row; the cascade is what does.)
 */
export async function DELETE() {
  const gate = await requireUser()
  if ('response' in gate) return gate.response

  const service = createServiceClient()
  const { error } = await service.auth.admin.deleteUser(gate.user.id)
  if (error) return dbErrorResponse(error, 'Could not delete your account. Try again.')

  return NextResponse.json({ ok: true })
}
