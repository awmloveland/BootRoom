import { render } from '@react-email/render'
import { createServiceClient } from '@/lib/supabase/service'
import { getResendClient } from '@/lib/email/resend'
import { JoinRequestAdminEmail } from '@/lib/email/templates/JoinRequestAdminEmail'
import { JoinRequestStatusEmail } from '@/lib/email/templates/JoinRequestStatusEmail'
import { SITE } from '@/lib/shareLinks'

const FROM_ADDRESS = 'notifications@craft-football.com'

export async function notifyAdminsOfJoinRequest(
  gameId: string,
  requester: { userId: string; email: string; message: string | null }
): Promise<void> {
  const db = createServiceClient()

  const { data: league, error: leagueError } = await db
    .from('games')
    .select('name, slug')
    .eq('id', gameId)
    .single()

  if (leagueError || !league) throw new Error(`League not found: ${gameId}`)

  const { data: adminMembers, error: membersError } = await db
    .from('game_members')
    .select('user_id')
    .eq('game_id', gameId)
    .in('role', ['admin', 'creator'])

  if (membersError) throw membersError
  if (!adminMembers?.length) return

  const userResults = await Promise.all(
    (adminMembers as { user_id: string }[]).map(m =>
      db.auth.admin.getUserById(m.user_id)
    )
  )
  const adminEmails = userResults
    .filter(r => !r.error && r.data.user?.email)
    .map(r => r.data.user!.email as string)

  if (!adminEmails.length) return

  const { data: profile } = await db
    .from('profiles')
    .select('display_name')
    .eq('id', requester.userId)
    .single()

  const { name: leagueName, slug } = league as { name: string; slug: string }
  if (!slug) throw new Error(`League ${gameId} has no slug`)

  const requesterName =
    (profile as { display_name: string | null } | null)?.display_name ?? requester.email

  const html = await render(
    JoinRequestAdminEmail({
      leagueName,
      requesterName,
      requesterEmail: requester.email,
      message: requester.message,
      membersPageUrl: `${SITE}/${slug}/settings`,
    })
  )

  const resend = getResendClient()
  await Promise.all(
    adminEmails.map(adminEmail =>
      resend.emails.send({
        from: FROM_ADDRESS,
        to: adminEmail,
        subject: `New join request for ${leagueName}`,
        html,
      })
    )
  )
}

export async function notifyRequesterOfReview(
  requestId: string,
  action: 'approved' | 'declined'
): Promise<void> {
  const db = createServiceClient()

  const { data: joinRequest, error } = await db
    .from('game_join_requests')
    .select('user_id, display_name, games(name, slug)')
    .eq('id', requestId)
    .single()

  if (error || !joinRequest) throw new Error(`Join request not found: ${requestId}`)

  // games is a many-to-one embed, so PostgREST returns a single object at
  // runtime. The untyped client infers an array, hence the cast via unknown.
  const req = joinRequest as unknown as {
    user_id: string
    display_name: string
    games: { name: string; slug: string } | null
  }

  const league = req.games
  if (!league) throw new Error(`League not found for request: ${requestId}`)
  if (!league.slug) throw new Error(`League for request ${requestId} has no slug`)

  // The address the account signs in with, never the copy on the request or
  // the profile: both can be edited through the data API, and this would then
  // email a stranger.
  const { data: account, error: accountError } = await db.auth.admin.getUserById(req.user_id)
  const to = account?.user?.email
  if (accountError || !to) throw new Error(`No account email for request: ${requestId}`)

  const html = await render(
    JoinRequestStatusEmail({
      leagueName: league.name,
      requesterName: req.display_name,
      action,
      leagueUrl: action === 'approved' ? `${SITE}/${league.slug}` : null,
    })
  )

  const resend = getResendClient()
  await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject:
      action === 'approved'
        ? `You've been approved to join ${league.name}`
        : `Update on your request to join ${league.name}`,
    html,
  })
}
