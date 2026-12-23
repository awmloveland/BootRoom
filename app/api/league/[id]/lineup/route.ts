import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { requireLeagueAdmin, rpcErrorResponse } from '@/lib/apiAuth'
import { isSide, isWeekKey, MAX_LINEUP_METADATA, recordedWeekConflict } from '@/lib/recordedWeek'
import { revalidateLeague } from '@/lib/leagueCache'
import type { SaveLineupInput } from '@/lib/types'

const numberOrNull = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null)

function parseBody(body: unknown): SaveLineupInput | null {
  const b = body as Record<string, unknown>
  if (!b || typeof b !== 'object') return null
  if (!isWeekKey(b.season, b.week, b.date)) return null
  if (!isSide(b.teamA) || !isSide(b.teamB)) return null
  if (typeof b.format === 'string' && b.format.length > 20) return null
  if (b.lineupMetadata && JSON.stringify(b.lineupMetadata).length > MAX_LINEUP_METADATA) return null
  return {
    season: b.season as string,
    week: b.week as number,
    date: b.date as string,
    format: typeof b.format === 'string' && b.format ? b.format : null,
    teamA: b.teamA,
    teamB: b.teamB,
    lineupMetadata: b.lineupMetadata && typeof b.lineupMetadata === 'object' ? (b.lineupMetadata as Record<string, unknown>) : null,
    teamARating: numberOrNull(b.teamARating),
    teamBRating: numberOrNull(b.teamBRating),
  }
}

/** POST — admin-only. Saves (or replaces) the scheduled line-up via save_lineup. Returns { weekId }. */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) return gate.response

  const input = parseBody(await req.json().catch(() => null))
  if (!input) return NextResponse.json({ error: 'Invalid line-up' }, { status: 400 })

  const supabase = await createClient()
  const conflict = await recordedWeekConflict(supabase, id, input.season, input.week)
  if (conflict) return conflict

  const { data, error } = await supabase.rpc('save_lineup', {
    p_game_id: id,
    p_season: input.season,
    p_week: input.week,
    p_date: input.date,
    p_format: input.format,
    p_team_a: input.teamA,
    p_team_b: input.teamB,
    p_lineup_metadata: input.lineupMetadata,
    p_team_a_rating: input.teamARating,
    p_team_b_rating: input.teamBRating,
  })
  if (error) return rpcErrorResponse(error, 'Could not save the line-up. Try again.')
  revalidateLeague(id)
  return NextResponse.json({ weekId: data as string })
}
