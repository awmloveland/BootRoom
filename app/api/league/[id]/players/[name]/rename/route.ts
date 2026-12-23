import { createClient } from '@/lib/supabase/server'
import { requireLeagueAdmin, rpcErrorResponse } from '@/lib/apiAuth'
import { revalidateLeague } from '@/lib/leagueCache'
import { NextResponse } from 'next/server'
import { parseRenameName } from '@/lib/playerUtils'

/** PATCH — rename a player and cascade through all league data. Admin only. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; name: string }> }
) {
  const { id, name: oldName } = await params

  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) return gate.response
  const supabase = await createClient()

  const body = await request.json().catch(() => null)
  const newName = parseRenameName(body?.new_name)
  if (!newName) return NextResponse.json({ error: 'new_name is required' }, { status: 400 })

  let decodedOldName: string
  try {
    decodedOldName = decodeURIComponent(oldName)
  } catch {
    return NextResponse.json({ error: 'Player not found' }, { status: 404 })
  }

  const { error } = await supabase.rpc('admin_rename_player', {
    p_game_id: id,
    p_old_name: decodedOldName,
    p_new_name: newName,
  })

  if (error) {
    if (error.message.includes('name_already_exists')) {
      return NextResponse.json({ error: 'Name already exists in this league' }, { status: 409 })
    }
    return rpcErrorResponse(error, 'Could not rename the player. Try again.')
  }

  revalidateLeague(id)
  return NextResponse.json({ ok: true, new_name: newName })
}
