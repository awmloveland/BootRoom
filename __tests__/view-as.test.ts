// __tests__/view-as.test.ts
// View league as (lib/viewAs.ts): who gets in, that every visit is logged, and
// that nothing can be changed. The database is a small in-memory stand-in
// that applies the filters it is given, so a missing check shows up here.
import { NextRequest } from 'next/server'
import { cookies } from 'next/headers'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { mockAuthNamespace } from '@/lib/__tests__/helpers/supabase-auth'

jest.mock('next/headers', () => ({ cookies: jest.fn(), headers: jest.fn() }))
jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/supabase/service', () => ({ createServiceClient: jest.fn() }))
jest.mock('next/cache', () => ({ unstable_cache: (fn: unknown) => fn, revalidateTag: jest.fn() }))

import { DELETE, POST } from '@/app/api/platform/leagues/[id]/view/route'
import { GET as getMembers } from '@/app/api/league/[id]/members/route'
import { GET as getPlayers, POST as addPlayer } from '@/app/api/league/[id]/players/route'
import { POST as createInvite } from '@/app/api/invites/route'
import { requireLeagueAdmin } from '@/lib/apiAuth'
import {
  ensureUnrecordedWeek, getAllPlayerClaims, getAuthAndRole, getLeagueMembers, getPendingJoinRequests, getPendingRequests, getPlayerStats,
} from '@/lib/fetchers'
import { proxy } from '@/proxy'
import { VIEW_AS_COOKIE, VIEW_AS_SECONDS } from '@/lib/viewAs'

const LEAGUE = '11111111-1111-4111-8111-111111111111'
const OTHER_LEAGUE = '22222222-2222-4222-8222-222222222222'
const ENTRY = '33333333-3333-4333-8333-333333333333'
const WILL = { id: 'platform-admin', email: 'admin@example.com' }
const STRANGER = { id: 'someone', email: 'someone@example.com' }

type Row = Record<string, unknown>
let tables: Record<string, Row[]>
let writes: string[]
let insertFails: boolean
const serviceRpc = jest.fn()

function from(table: string) {
  let rows = [...(tables[table] ?? [])]
  let failed = false
  const result = () => ({ data: failed ? null : rows, error: failed ? { message: 'down' } : null })
  const one = async () => ({ data: failed ? null : rows[0] ?? null, error: failed ? { message: 'down' } : null })
  const q: Record<string, unknown> = {
    select: () => q,
    order: () => q,
    eq: (col: string, v: unknown) => { rows = rows.filter((r) => r[col] === v); return q },
    in: (col: string, vs: unknown[]) => { rows = rows.filter((r) => vs.includes(r[col])); return q },
    gte: (col: string, v: string) => { rows = rows.filter((r) => String(r[col]) >= v); return q },
    insert: (row: Row) => {
      writes.push(table)
      failed = insertFails
      rows = [{ id: ENTRY, created_at: new Date().toISOString(), ...row }]
      if (!failed) (tables[table] ??= []).push(rows[0])
      return q
    },
    maybeSingle: one,
    single: one,
    then: (resolve: (r: unknown) => unknown) => resolve(result()),
  }
  return q
}

/** Signs `user` in. Unless they run the league, the database answers them as it does a stranger. */
function signIn(user: typeof WILL | null, cookie?: string, runsLeague = false) {
  const rpc = jest.fn(async (name: string) => (name === 'is_game_admin' ? { data: runsLeague, error: null } : { data: [], error: null }))
  ;(createClient as jest.Mock).mockResolvedValue({ auth: mockAuthNamespace(user), rpc, from })
  ;(cookies as jest.Mock).mockResolvedValue({ get: (n: string) => (n === VIEW_AS_COOKIE && cookie ? { value: cookie } : undefined) })
  return rpc
}

const logEntry = (over: Row = {}): Row => ({
  id: ENTRY, action: 'view_league_admin', actor_id: WILL.id, game_id: LEAGUE, created_at: new Date().toISOString(), ...over,
})
const COOKIE = `${LEAGUE}.${ENTRY}`
const params = { params: Promise.resolve({ id: LEAGUE }) }
const post = (body: unknown = { as: 'admin' }) => POST(new Request('http://localhost', { method: 'POST', body: JSON.stringify(body) }), params)

const saved = process.env.PLATFORM_ADMIN_IDS
beforeEach(() => {
  jest.resetAllMocks()
  process.env.PLATFORM_ADMIN_IDS = WILL.id
  writes = []
  insertFails = false
  tables = {
    games: [{ id: LEAGUE, name: 'Thursday Fives', slug: 'thursday-fives-k7x' }],
    platform_audit_log: [],
    game_members: [
      { game_id: LEAGUE, user_id: 'u2', role: 'member', joined_at: '2026-01-01' },
      { game_id: LEAGUE, user_id: 'u1', role: 'creator', joined_at: '2026-01-02' },
      { game_id: OTHER_LEAGUE, user_id: 'u9', role: 'creator', joined_at: '2026-01-02' },
    ],
    profiles: [
      { id: 'u1', email: 'u1@example.com', display_name: 'Marcus Reid' },
      { id: 'u2', email: 'u2@example.com', display_name: 'Priya Nair' },
    ],
    player_claims: [{ id: 'c1', game_id: LEAGUE, user_id: 'u2', player_name: 'Priya', admin_override_name: 'Priya N', status: 'approved' }],
    player_attributes: [{ game_id: LEAGUE, name: 'Priya N', rating: 2, mentality: 'balanced' }],
    game_join_requests: [
      { id: 'j1', game_id: LEAGUE, user_id: 'u3', display_name: 'Callum Shaw', status: 'pending' },
      { id: 'j2', game_id: LEAGUE, user_id: 'u4', display_name: 'Rav Singh', status: 'declined' },
    ],
  }
  serviceRpc.mockResolvedValue({ data: [], error: null })
  ;(createServiceClient as jest.Mock).mockReturnValue({ from, rpc: serviceRpc })
})
afterAll(() => {
  if (saved === undefined) delete process.env.PLATFORM_ADMIN_IDS
  else process.env.PLATFORM_ADMIN_IDS = saved
})

describe('starting and stopping', () => {
  it.each([['signed-out visitors', null], ['anyone who is not a platform admin', STRANGER]])('is a 404 for %s', async (_l, user) => {
    signIn(user)
    for (const res of [await post(), await DELETE()]) {
      expect(res.status).toBe(404)
      expect(res.headers.get('set-cookie')).toBeNull()
    }
    expect(createServiceClient).not.toHaveBeenCalled()
  })

  it('logs who opened which league, and only then sets a private cookie', async () => {
    signIn(WILL)
    const res = await post()
    expect(res.status).toBe(200)
    expect(tables.platform_audit_log).toEqual([
      expect.objectContaining({
        action: 'view_league_admin', actor_id: WILL.id, actor_email: WILL.email, game_id: LEAGUE, game_slug: 'thursday-fives-k7x', game_name: 'Thursday Fives',
      }),
    ])
    expect(writes).toEqual(['platform_audit_log'])
    expect(res.headers.get('set-cookie')).toContain(`${VIEW_AS_COOKIE}=${COOKIE}`)
    expect(res.headers.get('set-cookie')).toMatch(/HttpOnly/i)
  })

  it('sets no cookie when the visit cannot be logged', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {})
    signIn(WILL)
    insertFails = true
    const res = await post()
    expect(res.status).toBe(500)
    expect(res.headers.get('set-cookie')).toBeNull()
  })

  it.each([[{}], [{ as: 'creator' }], [{ as: 'toString' }], [null]])('refuses %j as a view', async (body) => {
    signIn(WILL)
    expect((await post(body)).status).toBe(400)
    expect(writes).toEqual([])
  })

  it.each(['public', 'member'])('logs which view was opened: %s', async (as) => {
    signIn(WILL)
    expect((await post({ as })).status).toBe(200)
    expect(tables.platform_audit_log[0].action).toBe(`view_league_${as}`)
  })

  it('is a 404 for a league that does not exist', async () => {
    signIn(WILL)
    tables.games = []
    expect((await post()).status).toBe(404)
    expect(writes).toEqual([])
  })

  it('clears the cookie on stop', async () => {
    signIn(WILL, COOKIE)
    expect((await DELETE()).headers.get('set-cookie')).toMatch(/Max-Age=0/i)
  })
})

describe('who counts as viewing', () => {
  it('shows the league as an admin sees it, marked view only', async () => {
    signIn(WILL, COOKIE)
    tables.platform_audit_log = [logEntry()]
    await expect(getAuthAndRole(LEAGUE)).resolves.toMatchObject({ userRole: 'admin', viewOnly: true })
  })

  it.each<[string, { user?: typeof WILL; cookie?: string; entry?: Row | null; league?: string }]>([
    ['without the cookie', { cookie: undefined }],
    ['with a cookie that is not one of ours', { cookie: 'yes' }],
    ['when the visit is not in the log', { cookie: COOKIE, entry: null }],
    ['when the log entry is a deletion', { cookie: COOKIE, entry: logEntry({ action: 'delete_league' }) }],
    ["with someone else's log entry", { cookie: COOKIE, entry: logEntry({ actor_id: 'another-admin' }) }],
    ['when the log entry is for another league', { cookie: COOKIE, entry: logEntry({ game_id: OTHER_LEAGUE }) }],
    ['in a league other than the one opened', { cookie: COOKIE, league: OTHER_LEAGUE }],
    ['after an hour', { cookie: COOKIE, entry: logEntry({ created_at: new Date(Date.now() - VIEW_AS_SECONDS * 1000 - 1000).toISOString() }) }],
    ['for someone who is not a platform admin, even with a matching entry', { user: STRANGER, cookie: COOKIE, entry: logEntry({ actor_id: STRANGER.id }) }],
  ])('is an ordinary visitor %s', async (_label, { user = WILL, cookie, entry = logEntry(), league = LEAGUE }) => {
    signIn(user, cookie)
    tables.platform_audit_log = entry ? [entry] : []
    await expect(getAuthAndRole(league)).resolves.toMatchObject({ userRole: null, viewOnly: false })
  })

  it.each([
    ['public', { user: null, userRole: null, isAuthenticated: false, viewOnly: true }],
    ['member', { user: WILL, userRole: 'member', isAuthenticated: true, viewOnly: true }],
    ['admin', { user: WILL, userRole: 'admin', isAuthenticated: true, viewOnly: true }],
  ])('sees what the %s sees, even in a league they run', async (as, expected) => {
    signIn(WILL, COOKIE, true)
    tables.platform_audit_log = [logEntry({ action: `view_league_${as}` })]
    await expect(getAuthAndRole(LEAGUE)).resolves.toEqual(expected)
    tables.game_members.push({ game_id: LEAGUE, user_id: WILL.id, role: 'creator' })
    await expect(getAuthAndRole(LEAGUE)).resolves.toEqual(expected)
  })
})

describe('what the viewer sees', () => {
  beforeEach(() => {
    signIn(WILL, COOKIE)
    tables.platform_audit_log = [logEntry()]
  })

  it("lists this league's members, creator first, without the viewer", async () => {
    const members = await getLeagueMembers(LEAGUE)
    expect(members.map((m) => [m.display_name, m.role, m.linked_player_name])).toEqual([
      ['Marcus Reid', 'creator', null],
      ['Priya Nair', 'member', 'Priya N'],
    ])
    expect(await (await getMembers(new Request('http://localhost'), params)).json()).toEqual(members)
  })

  it('shows pending requests, claims and player strengths', async () => {
    serviceRpc.mockResolvedValue({ data: [{ name: 'Priya N', rating: 3, played: 1 }], error: null })
    expect((await getPendingJoinRequests(LEAGUE)).map((r) => r.display_name)).toEqual(['Callum Shaw'])
    expect(await getPendingRequests(LEAGUE)).toEqual({ joinNames: ['Callum Shaw'], claimNames: [] })
    expect(await getAllPlayerClaims(LEAGUE)).toEqual([expect.objectContaining({ display_name: 'Priya Nair', email: 'u2@example.com' })])
    expect((await getPlayerStats(LEAGUE))[0].strength).not.toBeNull()
    const res = await getPlayers(new Request('http://localhost'), params)
    expect(await res.json()).toEqual([expect.objectContaining({ name: 'Priya N', linked_display_name: 'Priya Nair' })])
  })

  it.each(['public', 'member'])('shows no admin data when viewing as %s, even in a league they run', async (as) => {
    signIn(WILL, COOKIE, true)
    tables.platform_audit_log = [logEntry({ action: `view_league_${as}` })]
    serviceRpc.mockResolvedValue({ data: [{ name: 'Priya N', rating: 3, played: 1 }], error: null })
    expect(await getLeagueMembers(LEAGUE)).toEqual([])
    expect(await getAllPlayerClaims(LEAGUE)).toEqual([])
    expect(await getPendingJoinRequests(LEAGUE)).toEqual([])
    expect((await getPlayerStats(LEAGUE))[0].strength).toBeNull()
    expect(await (await getMembers(new Request('http://localhost'), params)).json()).toEqual([])
    expect((await getPlayers(new Request('http://localhost'), params)).status).toBe(403)
  })

  it('shows none of it to the same person once they stop', async () => {
    signIn(WILL)
    expect(await getPendingRequests(LEAGUE)).toEqual({ joinNames: [], claimNames: [] })
    expect(await getLeagueMembers(LEAGUE)).toEqual([])
    expect((await getPlayers(new Request('http://localhost'), params)).status).toBe(403)
  })
})

describe('nothing can be changed', () => {
  it('does not create a missed game by looking', async () => {
    jest.useFakeTimers().setSystemTime(new Date(2026, 3, 10, 12))
    try {
      signIn(WILL, COOKIE)
      tables.platform_audit_log = [logEntry()]
      await expect(ensureUnrecordedWeek(LEAGUE, [], 4)).resolves.toEqual([])
      expect(serviceRpc).not.toHaveBeenCalled()
    } finally {
      jest.useRealTimers()
    }
  })

  it.each([['a league they do not run', false], ['a league they run', true]])('is refused by the admin routes in %s, even past the proxy', async (_l, runs) => {
    const rpc = signIn(WILL, COOKIE, runs)
    tables.platform_audit_log = [logEntry()]
    const add = await addPlayer(new Request('http://localhost', { method: 'POST', body: '{"name":"New"}' }), params)
    const invite = await createInvite(new Request('http://localhost', { method: 'POST', body: JSON.stringify({ gameId: LEAGUE, role: 'admin' }) }))
    expect([add.status, invite.status]).toEqual([403, 403])
    expect(rpc).not.toHaveBeenCalled()
    expect(writes).toEqual([])
  })

  it('leaves their other leagues editable', async () => {
    signIn(WILL, COOKIE, true)
    await expect(requireLeagueAdmin(OTHER_LEAGUE)).resolves.toEqual({ user: WILL })
  })

  const send = (method: string, path: string, cookie = COOKIE) =>
    proxy(new NextRequest(`https://craft-football.com${path}`, { method, headers: { cookie: `${VIEW_AS_COOKIE}=${cookie}` } }))

  it.each([
    ['POST', 'join-requests'], ['PATCH', 'details'], ['PUT', 'roster'], ['DELETE', 'players/Priya'],
  ])('stops %s /api/league/[id]/%s at the proxy', async (method, path) => {
    const res = await send(method, `/api/league/${LEAGUE}/${path}`)
    expect(res.status).toBe(403)
    expect((await res.json()).error).toMatch(/nothing can be changed/)
  })

  it('lets reads, other leagues and stopping through', async () => {
    expect((await send('GET', `/api/league/${LEAGUE}/members`)).status).toBe(200)
    expect((await send('POST', `/api/league/${OTHER_LEAGUE}/lineup`)).status).toBe(200)
    expect((await send('DELETE', `/api/platform/leagues/${LEAGUE}/view`)).status).toBe(200)
  })
})
