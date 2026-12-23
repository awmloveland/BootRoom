import { createClient } from '@/lib/supabase/server'
import { dbErrorResponse, requireLeagueAdmin, requireUser } from '@/lib/apiAuth'
import { NextResponse } from 'next/server'
import type { FeatureKey } from '@/lib/types'
import { DEFAULT_FEATURES } from '@/lib/defaults'

/** GET — returns the league's feature flags, falling back to DEFAULT_FEATURES for missing rows. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const gate = await requireUser()
  if ('response' in gate) return gate.response
  const supabase = await createClient()

  const { data, error } = await supabase.from('league_features').select('*').eq('game_id', id)
  if (error) return dbErrorResponse(error, 'Could not load the features. Try again.')

  const featureMap = Object.fromEntries((data ?? []).map((f) => [f.feature, f]))
  const features = DEFAULT_FEATURES.map((def) => featureMap[def.feature] ?? def)

  return NextResponse.json(features)
}

/** PATCH — update one or more feature flags. Admin only. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params
  const gate = await requireLeagueAdmin(id)
  if ('response' in gate) return gate.response
  const supabase = await createClient()

  const body = await request.json().catch(() => null)
  const updates: unknown[] = Array.isArray(body) ? body : [body]
  const known = new Set<string>(DEFAULT_FEATURES.map((f) => f.feature))
  const isConfig = (v: unknown) => v === undefined || v === null || (typeof v === 'object' && !Array.isArray(v))

  const rows: {
    game_id: string
    feature: FeatureKey
    enabled: boolean
    config: object | null
    public_enabled: boolean
    public_config: object | null
    updated_at: string
  }[] = []
  for (const update of updates) {
    const u = (update ?? {}) as Record<string, unknown>
    // Only flags the app defines: anything else would be a row nothing reads.
    if (
      typeof u.feature !== 'string' || !known.has(u.feature)
      || typeof u.enabled !== 'boolean' || typeof u.public_enabled !== 'boolean'
      || !isConfig(u.config) || !isConfig(u.public_config)
    ) {
      return NextResponse.json({ error: 'Invalid feature update' }, { status: 400 })
    }
    rows.push({
      game_id: id,
      feature: u.feature as FeatureKey,
      enabled: u.enabled,
      config: (u.config as object | undefined) ?? null,
      public_enabled: u.public_enabled,
      public_config: (u.public_config as object | undefined) ?? null,
      updated_at: new Date().toISOString(),
    })
  }

  const { error } = await supabase
    .from('league_features')
    .upsert(rows, { onConflict: 'game_id,feature' })

  if (error) return dbErrorResponse(error, 'Could not save the features. Try again.')
  return NextResponse.json({ ok: true })
}
