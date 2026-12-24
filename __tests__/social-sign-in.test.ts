// The switches and server steps behind Apple and Google sign-in.
import { generateKeyPairSync, verify } from 'crypto'
import { appleClientSecret, appleKeyConfig, revokeAppleAccess } from '@/lib/appleRevoke'
import { socialProviders } from '@/lib/socialProviders'
import { createClient } from '@/lib/supabase/server'
import { createServiceClient } from '@/lib/supabase/service'
import { mockAuthNamespace } from '@/lib/__tests__/helpers/supabase-auth'
import { DELETE } from '@/app/api/auth/account/route'
import { GET as callback } from '@/app/auth/callback/route'

jest.mock('@/lib/supabase/server', () => ({ createClient: jest.fn() }))
jest.mock('@/lib/supabase/service', () => ({ createServiceClient: jest.fn() }))

const keys = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const privateKey = keys.privateKey.export({ type: 'pkcs8', format: 'pem' }).toString()
const config = { teamId: 'TEAM', keyId: 'KEY', privateKey, clientId: 'com.example.app' }
const idToken = (sub: string) => `x.${Buffer.from(JSON.stringify({ sub })).toString('base64url')}.y`
const realFetch = global.fetch
const env = { ...process.env }
afterEach(() => { global.fetch = realFetch; process.env = { ...env } })

function appleReplies(sub = 'apple-user', revokeOk = true) {
  const calls: string[] = []
  global.fetch = jest.fn(async (input: RequestInfo | URL) => {
    calls.push(String(input))
    if (String(input).endsWith('/auth/token')) return new Response(JSON.stringify({ refresh_token: 'r', id_token: idToken(sub) }))
    return new Response(null, { status: revokeOk ? 200 : 400 })
  }) as typeof fetch
  return calls
}

describe('socialProviders', () => {
  it('offers nothing until providers are listed', () => {
    expect(socialProviders(undefined)).toEqual([])
    expect(socialProviders('')).toEqual([])
    expect(socialProviders(' Google, apple ,github')).toEqual(['apple', 'google'])
  })
})

describe('Apple revocation', () => {
  it('needs all three key values', () => {
    expect(appleKeyConfig({ APPLE_TEAM_ID: 'a', APPLE_KEY_ID: 'b' })).toBeNull()
    expect(appleKeyConfig({ APPLE_TEAM_ID: 'a', APPLE_KEY_ID: 'b', APPLE_PRIVATE_KEY: 'c' })?.clientId).toBe('com.inactra.craftfootball')
  })

  it('signs a client secret Apple can verify', () => {
    const [header, claims, signature] = appleClientSecret(config, 1000).split('.')
    expect(verify('sha256', Buffer.from(`${header}.${claims}`), { key: keys.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(signature, 'base64url'))).toBe(true)
    expect(JSON.parse(Buffer.from(claims, 'base64url').toString())).toMatchObject({ iss: 'TEAM', sub: 'com.example.app', exp: 1300 })
  })

  it('exchanges the code, then revokes', async () => {
    const calls = appleReplies()
    await revokeAppleAccess('code', 'apple-user', config)
    expect(calls.map((u) => u.split('.com')[1])).toEqual(['/auth/token', '/auth/revoke'])
  })

  it('refuses a code for another Apple ID', async () => {
    const calls = appleReplies('someone-else')
    await expect(revokeAppleAccess('code', 'apple-user', config)).rejects.toThrow('different')
    expect(calls).toHaveLength(1)
  })
})

describe('DELETE /api/auth/account', () => {
  const deleteUser = jest.fn()
  beforeEach(() => {
    deleteUser.mockReset().mockResolvedValue({ error: null })
    ;(createClient as jest.Mock).mockResolvedValue({ auth: mockAuthNamespace({ id: 'u1' }) })
    ;(createServiceClient as jest.Mock).mockReturnValue({ auth: { admin: {
      deleteUser,
      getUserById: jest.fn().mockResolvedValue({ data: { user: { identities: [{ provider: 'apple', identity_data: { sub: 'apple-user' } }] } } }),
    } } })
    Object.assign(process.env, { APPLE_TEAM_ID: 'TEAM', APPLE_KEY_ID: 'KEY', APPLE_PRIVATE_KEY: privateKey })
  })
  const withCode = () => new Request('https://x/api/auth/account', { method: 'DELETE', body: JSON.stringify({ appleAuthorizationCode: 'code' }) })

  it('revokes Apple access before deleting', async () => {
    const calls = appleReplies()
    expect((await DELETE(withCode())).status).toBe(200)
    expect(calls).toHaveLength(2)
    expect(deleteUser).toHaveBeenCalledWith('u1')
  })

  it('keeps the account when Apple refuses', async () => {
    appleReplies('apple-user', false)
    const spy = jest.spyOn(console, 'error').mockImplementation(() => {})
    expect((await DELETE(withCode())).status).toBe(502)
    spy.mockRestore()
    expect(deleteUser).not.toHaveBeenCalled()
  })

  it('deletes as before when no code is sent', async () => {
    const calls = appleReplies()
    expect((await DELETE()).status).toBe(200)
    expect(calls).toHaveLength(0)
    expect(deleteUser).toHaveBeenCalledWith('u1')
  })
})

describe('GET /auth/callback', () => {
  function signedIn(provider: string, firstName: string | null) {
    const chain = { select: () => chain, eq: () => chain, maybeSingle: async () => ({ data: { first_name: firstName } }) }
    ;(createClient as jest.Mock).mockResolvedValue({
      auth: { exchangeCodeForSession: jest.fn().mockResolvedValue({ data: { user: { id: 'u1', app_metadata: { provider } } }, error: null }) },
      rpc: jest.fn(),
      from: () => chain,
    })
  }
  const go = async () => (await callback(new Request('https://craft.test/auth/callback?code=c&redirect=/new/name'))).headers.get('location')

  it('asks a nameless Apple account for a name, then carries on', async () => {
    signedIn('apple', null)
    await expect(go()).resolves.toBe('https://craft.test/your-name?redirect=%2Fnew%2Fname')
  })

  it.each([['apple', 'Sam'], ['email', null]])('goes straight on for %s with name %p', async (provider, name) => {
    signedIn(provider, name)
    await expect(go()).resolves.toBe('https://craft.test/new/name')
  })
})
