import { createServiceClient } from '@/lib/supabase/service'
import { dbErrorResponse, requireLeagueAdmin } from '@/lib/apiAuth'
import { revalidateLeague } from '@/lib/leagueCache'
import { moveWeekToSeasonOfDate } from '@/lib/recordedWeek'
import { NextResponse } from 'next/server'

/** PATCH — admin-only, updates the date on a scheduled week. Body: { date: "DD MMM YYYY" } */
export async function PATCH(
  req: Request,
  { params }: { params: Promise<{ id: string; weekId: string }> }
) {
  const { id, weekId } = await params
  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) return gate.response

  let body: unknown
  try {
    body = await req.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON body' }, { status: 400 })
  }

  const b = (body ?? {}) as Record<string, unknown>
  const date = typeof b.date === 'string' ? b.date.trim() : ''
  if (!date || !/^\d{2} [A-Za-z]{3} \d{4}$/.test(date)) {
    return NextResponse.json({ error: 'date must be "DD MMM YYYY" format' }, { status: 400 })
  }

  const service = createServiceClient()
  const { error } = await service
    .from('weeks')
    .update({ date })
    .eq('id', weekId)
    .eq('game_id', id)
    .eq('status', 'scheduled')

  const failed = error ?? (await moveWeekToSeasonOfDate(service, id, weekId, date))
  if (failed) return dbErrorResponse(failed, 'Could not change the date. Try again.')
  revalidateLeague(id)
  return NextResponse.json({ ok: true })
}
