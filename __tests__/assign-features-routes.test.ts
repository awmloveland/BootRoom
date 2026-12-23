import { createClient } from '@/lib/supabase/server'
import { mockAuthNamespace } from '@/lib/__tests__/helpers/supabase-auth'

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))

import { POST as assignLink } from '@/app/api/league/[id]/player-claims/assign/route'
import { PATCH as patchFeatures } from '@/app/api/league/[id]/features/route'

const rpc = jest.fn()
const upsert = jest.fn()

function setup({ admin = true } = {}) {
  rpc.mockImplementation(async (name: string) => {
    if (name === 'is_game_admin') return { data: admin, error: null }
    if (name === 'get_league_members') return { data: [{ user_id: 'u1' }, { user_id: 'u-member' }], error: null }
    return { data: null, error: null }
  })
  upsert.mockResolvedValue({ error: null })
  ;(createClient as jest.Mock).mockResolvedValue({
    auth: mockAuthNamespace({ id: 'u1', email: 'a@example.com' }),
    rpc,
    from: jest.fn(() => ({ upsert })),
  })
}

function json(body: unknown, method = 'POST') {
  return new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

const league = { params: Promise.resolve({ id: 'g1' }) }

beforeEach(() => {
  rpc.mockReset()
  upsert.mockReset()
})

describe('POST player-claims/assign', () => {
  it('links a member of the league', async () => {
    setup()
    const res = await assignLink(json({ user_id: 'u-member', player_name: 'Alice' }) as never, league)
    expect(res.status).toBe(201)
    expect(rpc).toHaveBeenCalledWith('assign_player_link', { p_game_id: 'g1', p_user_id: 'u-member', p_player_name: 'Alice' })
  })

  it('refuses someone who is not in the league, so their name and email are never listed', async () => {
    setup()
    const res = await assignLink(json({ user_id: 'u-outsider', player_name: 'Alice' }) as never, league)
    expect(res.status).toBe(400)
    expect(rpc).not.toHaveBeenCalledWith('assign_player_link', expect.anything())
  })

  it('answers 403 to a caller who is not an admin', async () => {
    setup({ admin: false })
    const res = await assignLink(json({ user_id: 'u-member', player_name: 'Alice' }) as never, league)
    expect(res.status).toBe(403)
    expect(rpc).not.toHaveBeenCalledWith('get_league_members', expect.anything())
  })
})

describe('PATCH features', () => {
  it.each([
    ['a flag the app does not define', { feature: 'made_up', enabled: true, public_enabled: true }],
    ['a body that is not an update', null],
  ])('rejects %s without writing', async (_label, body) => {
    setup()
    const res = await patchFeatures(json(body, 'PATCH'), league)
    expect(res.status).toBe(400)
    expect(upsert).not.toHaveBeenCalled()
  })
})
