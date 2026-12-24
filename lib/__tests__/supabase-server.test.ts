// Which session a server client answers for: the app's bearer token or the
// website's cookies, and never one standing in for the other.
import { createSign, generateKeyPairSync } from 'crypto'
import { cookies, headers } from 'next/headers'
import { createServerClient } from '@supabase/ssr'
import { createClient } from '@/lib/supabase/server'
import { getSessionUser } from '@/lib/supabase/session'

jest.mock('next/headers', () => ({ cookies: jest.fn(), headers: jest.fn() }))
jest.mock('@supabase/ssr', () => ({ createServerClient: jest.fn(() => 'cookie client') }))
jest.mock('@/lib/supabase/env', () => ({
  getSupabaseUrl: () => 'https://project.supabase.test',
  getSupabaseAnonKey: () => 'anon-key',
}))

const ours = generateKeyPairSync('rsa', { modulusLength: 2048 })
const theirs = generateKeyPairSync('rsa', { modulusLength: 2048 })
const b64 = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url')

function tokenFor(sub: string, { key = ours.privateKey, exp = Math.floor(Date.now() / 1000) + 3600 } = {}) {
  const body = `${b64({ alg: 'RS256', typ: 'JWT', kid: 'k1' })}.${b64({ sub, email: 'app@example.com', exp })}`
  return `${body}.${createSign('RSA-SHA256').update(body).sign(key, 'base64url')}`
}

const requests: { url: string; authorization: string | null }[] = []
const realFetch = global.fetch
beforeEach(() => {
  jest.clearAllMocks()
  requests.length = 0
  ;(cookies as jest.Mock).mockResolvedValue({ getAll: () => [], set: jest.fn() })
  global.fetch = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    requests.push({ url, authorization: new Headers(init?.headers).get('authorization') })
    const jwks = { keys: [{ ...ours.publicKey.export({ format: 'jwk' }), kid: 'k1', alg: 'RS256', key_ops: ['verify'] }] }
    return new Response(JSON.stringify(url.includes('jwks') ? jwks : []), { headers: { 'content-type': 'application/json' } })
  }) as typeof fetch
})
afterAll(() => { global.fetch = realFetch })

function sendHeader(authorization?: string) {
  ;(headers as jest.Mock).mockResolvedValue(new Headers(authorization ? { authorization } : {}))
}

describe('createClient', () => {
  it.each([undefined, 'Basic abc', 'Bearer', 'Bearer '])('uses the cookies when the header is %p', async (header) => {
    sendHeader(header)
    await expect(createClient()).resolves.toBe('cookie client')
  })

  it('answers for the bearer token, and never opens the cookies', async () => {
    sendHeader(`Bearer ${tokenFor('app-user')}`)
    const client = await createClient()
    await expect(getSessionUser(client)).resolves.toEqual({ id: 'app-user', email: 'app@example.com' })
    expect(createServerClient).not.toHaveBeenCalled()
    expect(cookies).not.toHaveBeenCalled()
  })

  it('sends the token with table reads, so row level security applies to that user', async () => {
    const token = tokenFor('app-user')
    sendHeader(`bearer ${token}`)
    await (await createClient()).from('player_claims').select('status')
    expect(requests.find((r) => r.url.includes('player_claims'))?.authorization).toBe(`Bearer ${token}`)
  })

  it.each([
    ['expired', tokenFor('app-user', { exp: 1 })],
    ['forged', tokenFor('app-user', { key: theirs.privateKey })],
    ['not a token', 'nonsense'],
  ])('is signed out when the token is %s, whatever the cookies hold', async (_label, token) => {
    sendHeader(`Bearer ${token}`)
    await expect(getSessionUser(await createClient())).resolves.toBeNull()
    expect(createServerClient).not.toHaveBeenCalled()
  })
})
