// app/api/platform/leagues/[id]/view/route.ts
import { NextResponse } from 'next/server'
import { dbErrorResponse, requirePlatformAdmin } from '@/lib/apiAuth'
import { createServiceClient } from '@/lib/supabase/service'
import { VIEW_AS_ACTIONS, VIEW_AS_COOKIE, VIEW_AS_SECONDS, isViewAs, viewAsCookieValue } from '@/lib/viewAs'

const COOKIE = { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', path: '/' } as const

/**
 * POST: platform admins only. Body: { as: 'public' | 'member' | 'admin' }.
 * Starts viewing this league as they see it, view only, for an hour. The visit is logged first; if that fails there
 * is no cookie. See lib/viewAs.ts.
 */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const gate = await requirePlatformAdmin()
  if ('response' in gate) return gate.response
  const { id } = await params
  const body = (await req.json().catch(() => null)) as { as?: unknown } | null
  if (!isViewAs(body?.as)) return NextResponse.json({ error: 'as must be public, member or admin' }, { status: 400 })

  const service = createServiceClient()
  // An id that is not a uuid fails this look-up and lands on the 404 too.
  const { data: game } = await service.from('games').select('id, name, slug').eq('id', id).maybeSingle()
  if (!game) return NextResponse.json({ error: 'Not found' }, { status: 404 })

  const { data: entry, error } = await service
    .from('platform_audit_log')
    .insert({
      action: VIEW_AS_ACTIONS[body.as],
      actor_id: gate.user.id,
      actor_email: gate.user.email,
      game_id: game.id,
      game_slug: game.slug,
      game_name: game.name,
    })
    .select('id')
    .single()
  if (error || !entry) return dbErrorResponse(error, 'Could not open the league. Try again.')

  const res = NextResponse.json({ ok: true })
  res.cookies.set(VIEW_AS_COOKIE, viewAsCookieValue(game.id, entry.id), { ...COOKIE, maxAge: VIEW_AS_SECONDS })
  return res
}

/** DELETE: stops viewing. */
export async function DELETE() {
  const gate = await requirePlatformAdmin()
  if ('response' in gate) return gate.response
  const res = NextResponse.json({ ok: true })
  res.cookies.set(VIEW_AS_COOKIE, '', { ...COOKIE, maxAge: 0 })
  return res
}
