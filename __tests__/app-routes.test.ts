// The iOS app's read routes, run against the real fetchers with a fake
// database, as each kind of caller. What matters most is who gets what.
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { mockAuthNamespace } from '@/lib/__tests__/helpers/supabase-auth'

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/supabase/service', () => ({ createServiceClient: jest.fn() }))
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: jest.fn() }))
jest.mock('@/lib/usageSummary', () => ({ getUsage: jest.fn().mockResolvedValue({ ok: true }) }))

import { GET as getHome } from '@/app/api/app/home/route'
import { GET as getAccount } from '@/app/api/app/account/route'
import { GET as getLeague } from '@/app/api/app/league/[slug]/route'
import { GET as getSettings } from '@/app/api/app/league/[slug]/settings/route'
import { GET as getMoney } from '@/app/api/app/league/[slug]/money/route'
import { GET as getPlatform } from '@/app/api/app/platform/route'
import { GET as getPlatformLeague } from '@/app/api/app/platform/[id]/route'
import { GET as getPlatformUsage } from '@/app/api/app/platform/usage/route'

type Row = Record<string, unknown>
type Caller = 'visitor' | 'outsider' | 'member' | 'admin' | 'creator' | 'platform'

const G1 = '11111111-1111-4111-8111-111111111111'
const G2 = '22222222-2222-4222-8222-222222222222'
const W1 = '33333333-3333-4333-8333-333333333333'
const SLUG = 'thursday-fives-k7x'

const game = {
  id: G1, name: 'Thursday Fives', slug: SLUG, day: 'Thursday', kickoff_time: '18:30', location: 'Riverside 3G',
  bio: null, created_at: '2026-11-01T10:00:00Z',
}
const otherGame = { ...game, id: G2, name: 'Other League', slug: 'other-league-b3n' }
const platformLeague = { id: G1, name: game.name, slug: SLUG, created_at: game.created_at, results: 1, members: 2, players: 2 }

const tables: Record<string, Row[]> = {
  games: [game, otherGame],
  game_members: [
    { game_id: G1, user_id: 'member', role: 'member', joined_at: '2026-11-02T10:00:00Z', games: game },
    { game_id: G1, user_id: 'admin', role: 'admin', joined_at: '2026-11-01T10:00:00Z', games: game },
    { game_id: G1, user_id: 'creator', role: 'creator', joined_at: '2026-11-01T10:00:00Z', games: game },
    // 'outsider' runs a different league: an admin, but not here.
    { game_id: G2, user_id: 'outsider', role: 'admin', joined_at: '2026-11-01T10:00:00Z', games: otherGame },
  ],
  game_join_requests: [{ game_id: G1, user_id: 'outsider', status: 'pending', games: game }],
  player_claims: [
    { game_id: G1, user_id: 'member', status: 'approved', player_name: 'Alice', admin_override_name: null },
  ],
  weeks: [
    {
      id: W1, game_id: G1, season: '2026', week: 1, date: '03 Dec 2026', status: 'played', format: '1-a-side',
      team_a: ['Alice'], team_b: ['Bob'], winner: 'teamA', notes: null, goal_difference: 3,
      team_a_rating: 10, team_b_rating: 9,
      lineup_metadata: {
        guests: [{ name: 'Bob +1', associated_player: 'Bob', strength: 'above' }],
        new_players: [{ name: 'Cara', mentality: 'balanced', strength: 'below' }],
        ratings: [{ name: 'Alice', team: 'A', wpr: 1.234, strength: 'above', played: 3, gamesMissed: 0, kind: 'roster' }],
      },
    },
  ],
  profiles: [{ id: 'member', email: 'member@example.com', first_name: 'Mem', last_name: 'Ber', display_name: null, created_at: null }],
}

const stats = (name: string, rating: number): Row => ({
  name, played: 1, won: 1, drew: 0, lost: 0, timesTeamA: 1, timesTeamB: 0, winRate: 100, qualified: false, points: 3,
  mentality: 'balanced', goalkeeper: false, rating, recentForm: 'W----',
})

const serviceRpc = jest.fn(async (name: string): Promise<{ data: unknown; error: null }> => ({
  data: name === 'get_player_stats_public' ? [stats('Alice', 3), stats('Bob', 1)]
    : name === 'platform_leagues' ? [platformLeague]
    : null,
  error: null,
}))

/** A client over `tables` that applies `eq` and `in`, enough for these reads. */
function db() {
  return {
    from: (table: string) => {
      let rows = tables[table] ?? []
      const chain: Record<string, unknown> = {
        eq: (col: string, v: unknown) => { rows = rows.filter((r) => !(col in r) || r[col] === v); return chain },
        in: (col: string, vs: unknown[]) => { rows = rows.filter((r) => vs.includes(r[col])); return chain },
        maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
        single: async () => ({ data: rows[0] ?? null, error: null }),
        then: (resolve: (r: unknown) => unknown) => resolve({ data: rows, count: rows.length, error: null }),
      }
      for (const m of ['select', 'gte', 'order', 'limit', 'range', 'overrideTypes']) chain[m] = () => chain
      return chain
    },
  }
}

function signIn(caller: Caller) {
  const isAdmin = caller === 'admin' || caller === 'creator'
  ;(createClient as jest.Mock).mockResolvedValue({
    ...db(),
    auth: mockAuthNamespace(caller === 'visitor' ? null : { id: caller, email: `${caller}@example.com` }),
    rpc: jest.fn(async (name: string, args: { p_game_id?: string }) => {
      if (name === 'is_game_admin') {
        const role = tables.game_members.find((m) => m.game_id === args.p_game_id && m.user_id === caller)?.role
        return { data: role === 'admin' || role === 'creator', error: null }
      }
      return { data: isAdmin && name === 'get_join_requests' ? [{ user_id: 'outsider', display_name: 'Out Sider' }] : [], error: null }
    }),
  })
}

const req = new Request('https://craft-football.com/api/app')
const at = (slug: string) => ({ params: Promise.resolve({ slug }) })

const savedIds = process.env.PLATFORM_ADMIN_IDS
const savedSecret = process.env.SHARE_SIGNING_SECRET
beforeEach(() => {
  jest.useFakeTimers({ now: new Date('2026-12-04T12:00:00Z') })
  jest.clearAllMocks()
  process.env.PLATFORM_ADMIN_IDS = 'platform'
  process.env.SHARE_SIGNING_SECRET = 'test-secret'
  ;(createServiceClient as jest.Mock).mockReturnValue({ ...db(), rpc: serviceRpc })
})
afterEach(() => jest.useRealTimers())
afterAll(() => {
  if (savedIds === undefined) delete process.env.PLATFORM_ADMIN_IDS
  else process.env.PLATFORM_ADMIN_IDS = savedIds
  if (savedSecret === undefined) delete process.env.SHARE_SIGNING_SECRET
  else process.env.SHARE_SIGNING_SECRET = savedSecret
})

describe('GET /api/app/league/[slug]', () => {
  it.each(['visitor', 'outsider', 'member'] as const)('hides every strength from a %s', async (caller) => {
    signIn(caller)
    const res = await getLeague(req, at(SLUG))
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('private, no-store')
    const body = await res.json()
    expect(body.players.map((p: Row) => p.strength)).toEqual([null, null])
    expect(body.weeks[0].lineupMetadata.guests[0].strength).toBe('average')
    expect(body.weeks[0].lineupMetadata.new_players[0].strength).toBe('average')
    expect(JSON.stringify(body)).not.toMatch(/wpr|"above"|"below"/)
    expect(body.pendingRequests).toEqual({ joinNames: [], claimNames: [] })
  })

  it.each(['admin', 'creator'] as const)('gives strengths and pending requests to the %s', async (caller) => {
    signIn(caller)
    const body = await (await getLeague(req, at(SLUG))).json()
    expect(body.role).toBe(caller)
    expect(body.players.map((p: Row) => p.strength)).not.toContain(null)
    expect(body.weeks[0].lineupMetadata.guests[0].strength).toBe('above')
    expect(body.pendingRequests.joinNames).toEqual(['Out Sider'])
  })

  it('tells each caller where they stand', async () => {
    const standing = async (caller: Caller) => {
      signIn(caller)
      const { isAuthenticated, role, joinStatus, claim } = await (await getLeague(req, at(SLUG))).json()
      return { isAuthenticated, role, joinStatus, player: claim.playerName }
    }
    await expect(standing('visitor')).resolves.toEqual({ isAuthenticated: false, role: null, joinStatus: null, player: null })
    await expect(standing('outsider')).resolves.toEqual({ isAuthenticated: true, role: null, joinStatus: 'pending', player: null })
    await expect(standing('member')).resolves.toEqual({ isAuthenticated: true, role: 'member', joinStatus: 'member', player: 'Alice' })
  })

  it('signs links to live tables and the league for members only', async () => {
    signIn('outsider')
    const outside = (await (await getLeague(req, at(SLUG))).json()).share
    expect(outside).toMatchObject({ leagueToken: null, tableUrls: {} })
    expect(outside.latestResultUrl).toContain(SLUG)

    signIn('member')
    const inside = (await (await getLeague(req, at(SLUG))).json()).share
    expect(inside.leagueToken).toEqual(expect.any(String))
    expect(Object.keys(inside.tableUrls)).not.toHaveLength(0)
  })

  it('records a missed game day for members, never on an outsider\'s visit', async () => {
    jest.setSystemTime(new Date('2026-12-14T12:00:00Z')) // Thursday 10 December has no row
    const recorded = () => serviceRpc.mock.calls.some(([name]) => name === 'create_unrecorded_week')
    for (const caller of ['visitor', 'outsider'] as const) {
      signIn(caller)
      await getLeague(req, at(SLUG))
    }
    expect(recorded()).toBe(false)
    signIn('member')
    await getLeague(req, at(SLUG))
    expect(recorded()).toBe(true)
  })

  it('is a 404 for an unknown league', async () => {
    signIn('member')
    expect((await getLeague(req, at('no-such-league'))).status).toBe(404)
  })
})

describe.each([
  ['settings', getSettings],
  ['money', getMoney],
])('GET /api/app/league/[slug]/%s', (_name, get) => {
  it.each([['visitor', 401], ['outsider', 403], ['member', 403], ['admin', 200], ['creator', 200]] as const)(
    'answers a %s with %i', async (caller, status) => {
      signIn(caller)
      expect((await get(req, at(SLUG))).status).toBe(status)
    })

  it('is a 404 for an unknown league', async () => {
    signIn('admin')
    expect((await get(req, at('no-such-league'))).status).toBe(404)
  })
})

describe('GET /api/app/home', () => {
  it('is a 401 when signed out', async () => {
    signIn('visitor')
    expect((await getHome()).status).toBe(401)
  })

  it('gives a member their leagues, with their own standing', async () => {
    signIn('member')
    const body = await (await getHome()).json()
    expect(body).toMatchObject({ pending: [], platformAdmin: false })
    expect(body.leagues).toHaveLength(1)
    expect(body.leagues[0]).toMatchObject({
      slug: SLUG, name: 'Thursday Fives', isAdmin: false, pendingCount: 0, hasResults: true, you: { form: 'W----' },
    })
  })

  it('lists the leagues still considering a request', async () => {
    signIn('outsider')
    const body = await (await getHome()).json()
    expect(body.leagues.map((l: Row) => l.slug)).toEqual(['other-league-b3n'])
    expect(body.pending).toEqual([{ id: G1, name: 'Thursday Fives', slug: SLUG }])
  })

  it('offers the portal to platform admins', async () => {
    signIn('platform')
    expect(await (await getHome()).json()).toEqual({ leagues: [], pending: [], platformAdmin: true })
  })
})

describe('GET /api/app/account', () => {
  it('is a 401 when signed out, and the caller\'s own details otherwise', async () => {
    signIn('visitor')
    expect((await getAccount()).status).toBe(401)
    signIn('member')
    expect(await (await getAccount()).json()).toMatchObject({ email: 'member@example.com', leagues: [{ id: G1, name: 'Thursday Fives' }] })
  })
})

describe('leagues nobody else could run', () => {
  const soleAdmin = async (caller: Caller) => {
    signIn(caller)
    return (await (await getAccount()).json()).soleAdminLeagues
  }

  it('names a league whose only admin is the caller, and no other', async () => {
    await expect(soleAdmin('outsider')).resolves.toEqual(['Other League'])
    await expect(soleAdmin('member')).resolves.toEqual([])
    await expect(soleAdmin('admin')).resolves.toEqual([]) // the creator can still run it
  })
})

describe('platform routes', () => {
  const routes = [
    ['overview', () => getPlatform()],
    ['league', () => getPlatformLeague(req, { params: Promise.resolve({ id: G1 }) })],
    ['usage', () => getPlatformUsage()],
  ] as const

  it.each(routes)('%s is a 404 for everyone but platform admins, and reads nothing', async (_name, get) => {
    for (const caller of ['visitor', 'member', 'creator'] as const) {
      signIn(caller)
      expect((await get()).status).toBe(404)
    }
    expect(createServiceClient).not.toHaveBeenCalled()
    signIn('platform')
    expect((await get()).status).toBe(200)
  })

  it('names a league\'s members', async () => {
    signIn('platform')
    const body = await (await getPlatformLeague(req, { params: Promise.resolve({ id: G1 }) })).json()
    expect(body.members[0]).toEqual({
      userId: 'member', name: 'Mem Ber', email: 'member@example.com', role: 'member', joinedAt: '2026-11-02T10:00:00Z',
    })
    expect(body.members[1]).toMatchObject({ name: 'Unknown', email: null })
  })

  it('is a 404 for an unknown league', async () => {
    signIn('platform')
    expect((await getPlatformLeague(req, { params: Promise.resolve({ id: G2 }) })).status).toBe(404)
  })
})
