import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { dbErrorResponse, requireLeagueAdmin, rpcErrorResponse } from '@/lib/apiAuth'
import { revalidateLeague } from '@/lib/leagueCache'
import { getAuthAndRole, getRosterPlayers } from '@/lib/fetchers'
import { ratingToStrength, strengthToRating } from '@/lib/strength'
import { parseAddPlayerBody } from '@/lib/playerUtils'
import { NextResponse } from 'next/server'

/** GET — returns all players in a league with linked member info. Admins, and platform admins viewing as one. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) {
    const { viewOnly, userRole } = await getAuthAndRole(id)
    if (viewOnly && userRole === 'admin') return NextResponse.json(await getRosterPlayers(id))
    return gate.response
  }
  const supabase = await createClient()

  const [playersResult, membersResult, statsResult] = await Promise.all([
    supabase
      .from('player_attributes')
      .select('name, rating, mentality')
      .eq('game_id', id)
      .order('name', { ascending: true }),
    supabase.rpc('get_league_members', { p_game_id: id }),
    // Service client: the stats function carries strengths, so only the server may call it.
    createServiceClient().rpc('get_player_stats_public', { p_game_id: id }),
  ])

  if (playersResult.error) {
    return dbErrorResponse(playersResult.error, 'Could not load the players. Try again.')
  }

  // Build map: player_name -> { linked_user_id, linked_display_name }
  type LinkInfo = { linked_user_id: string; linked_display_name: string }
  const linkMap = new Map<string, LinkInfo>()
  for (const m of membersResult.data ?? []) {
    if (m.linked_player_name) {
      linkMap.set(m.linked_player_name, {
        linked_user_id: m.user_id,
        linked_display_name: m.display_name || m.email,
      })
    }
  }

  // Build map: player_name -> played count
  const playedMap = new Map<string, number>()
  for (const s of (statsResult.data ?? []) as Array<{ name: string; played: number }>) {
    playedMap.set(s.name, Number(s.played ?? 0))
  }

  const result = (playersResult.data ?? []).map((p) => ({
    name: p.name,
    strength: ratingToStrength(Number(p.rating ?? 0)),
    mentality: p.mentality,
    played: playedMap.get(p.name) ?? 0,
    ...(linkMap.get(p.name) ?? { linked_user_id: null, linked_display_name: null }),
  }))

  return NextResponse.json(result)
}

/** POST — create a new roster player. Admin only. */
export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) return gate.response
  const supabase = await createClient()

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  const parsed = parseAddPlayerBody(body)
  if (!parsed) {
    return NextResponse.json({ error: 'Invalid request body' }, { status: 400 })
  }
  const { name, strength, mentality } = parsed

  // Case-insensitive collision check against existing roster.
  // Escape `%` and `_` so they are treated as literal characters, not SQL ILIKE wildcards.
  const escapedName = name.replace(/[\\%_]/g, '\\$&')
  const { data: existing, error: existingErr } = await supabase
    .from('player_attributes')
    .select('name')
    .eq('game_id', id)
    .ilike('name', escapedName)
    .maybeSingle()

  if (existingErr) {
    return dbErrorResponse(existingErr, 'Could not add the player. Try again.')
  }
  if (existing) {
    return NextResponse.json(
      { error: `A player named "${existing.name}" already exists in this league.` },
      { status: 409 }
    )
  }

  // Upsert via promote_roster RPC (same path used by lineup result confirmation)
  const entries = [{
    name,
    rating: strengthToRating(strength),
    mentality,
    goalkeeper: mentality === 'goalkeeper',
  }]

  const { error: rpcErr } = await supabase.rpc('promote_roster', {
    p_game_id: id,
    p_entries: entries,
  })

  if (rpcErr) {
    return rpcErrorResponse(rpcErr, 'Could not add the player. Try again.')
  }

  revalidateLeague(id)
  return NextResponse.json({
    name,
    strength,
    mentality,
    played: 0,
    linked_user_id: null,
    linked_display_name: null,
  })
}
