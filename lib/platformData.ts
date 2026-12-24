// lib/platformData.ts
// The platform portal's reads, across every league with the service role. Shared
// by the /platform pages and the iOS app's routes, which must each have checked
// isPlatformAdmin() first: nothing here does.
import 'server-only'
import { createServiceClient } from '@/lib/supabase/service'
import { daysAgo } from '@/lib/platform'
import { VIEW_AS_ACTIONS } from '@/lib/viewAs'
import type { PlatformAuditEntry, PlatformLeagueDetail, PlatformOverview } from '@/lib/appTypes'
import type { GameRole, PlatformLeague } from '@/lib/types'

export async function getPlatformOverview(): Promise<PlatformOverview> {
  const service = createServiceClient()
  const accounts = () => service.from('profiles').select('id', { count: 'exact', head: true })
  const auditLog = () => service.from('platform_audit_log').select('id, action, actor_email, game_name, game_slug, created_at')
  const [leaguesRes, accountsRes, accountsWeekRes, accountsMonthRes, logRes, viewsRes] = await Promise.all([
    // shortcut: PostgREST returns at most 1,000 rows, so this lists the newest 1,000 leagues; add paging before then
    service.rpc('platform_leagues'),
    accounts(),
    accounts().gte('created_at', daysAgo(7)),
    accounts().gte('created_at', daysAgo(30)),
    // Apart, so a run of visits never pushes a deletion off the list.
    auditLog().eq('action', 'delete_league').order('created_at', { ascending: false }).limit(20),
    auditLog().in('action', Object.values(VIEW_AS_ACTIONS)).order('created_at', { ascending: false }).limit(20),
  ])
  if (leaguesRes.error) console.error('[platform] platform_leagues failed', leaguesRes.error)
  if (logRes.error) console.error('[platform] audit log read failed', logRes.error)
  if (viewsRes.error) console.error('[platform] view log read failed', viewsRes.error)
  return {
    leagues: (leaguesRes.data ?? []) as PlatformLeague[],
    leaguesFailed: !!leaguesRes.error,
    accounts: { total: accountsRes.count ?? 0, week: accountsWeekRes.count ?? 0, month: accountsMonthRes.count ?? 0 },
    log: (logRes.data ?? []) as PlatformAuditEntry[],
    views: (viewsRes.data ?? []) as PlatformAuditEntry[],
  }
}

interface MemberRow { user_id: string; role: GameRole; joined_at: string }
interface ProfileRow { id: string; email: string; first_name: string | null; last_name: string | null; display_name: string | null }

/** One league with its members and newest weeks, or null when there is no such league. */
export async function getPlatformLeague(id: string): Promise<PlatformLeagueDetail | null> {
  const service = createServiceClient()
  // An id that is not a uuid makes the two table reads fail; the league is then not found below.
  const [leaguesRes, membersRes, weeksRes] = await Promise.all([
    service.rpc('platform_leagues'),
    service.from('game_members').select('user_id, role, joined_at').eq('game_id', id).order('joined_at'),
    service
      .from('weeks')
      .select('id, date, status, winner')
      .eq('game_id', id)
      .order('season', { ascending: false })
      .order('week', { ascending: false })
      .limit(5),
  ])
  if (leaguesRes.error) console.error('[platform] platform_leagues failed', leaguesRes.error)
  const league = ((leaguesRes.data ?? []) as PlatformLeague[]).find((l) => l.id === id)
  if (!league) return null

  const members = (membersRes.data ?? []) as MemberRow[]
  const { data: profileRows } = await service
    .from('profiles')
    .select('id, email, first_name, last_name, display_name')
    .in('id', members.map((m) => m.user_id))
  const profiles = new Map(((profileRows ?? []) as ProfileRow[]).map((p) => [p.id, p]))

  return {
    league,
    members: members.map((m) => {
      const p = profiles.get(m.user_id)
      return {
        userId: m.user_id,
        name: [p?.first_name, p?.last_name].filter(Boolean).join(' ') || p?.display_name || p?.email || 'Unknown',
        email: p?.email ?? null,
        role: m.role,
        joinedAt: m.joined_at,
      }
    }),
    weeks: (weeksRes.data ?? []) as PlatformLeagueDetail['weeks'],
  }
}
