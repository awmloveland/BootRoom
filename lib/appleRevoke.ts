// lib/appleRevoke.ts
// Apple requires an app to revoke its Sign in with Apple access when an account
// is deleted. The app sends a fresh authorisation code; exchanging it here and
// revoking the result means no Apple token is ever stored.
import 'server-only'
import { createPrivateKey, sign } from 'crypto'

const APPLE_ORIGIN = 'https://appleid.apple.com'

export interface AppleKeyConfig {
  teamId: string
  keyId: string
  privateKey: string
  clientId: string
}

/** Null until the Apple key is set up. */
export function appleKeyConfig(env: Record<string, string | undefined> = process.env): AppleKeyConfig | null {
  const teamId = env.APPLE_TEAM_ID?.trim()
  const keyId = env.APPLE_KEY_ID?.trim()
  const privateKey = env.APPLE_PRIVATE_KEY?.replace(/\\n/g, '\n').trim()
  if (!teamId || !keyId || !privateKey) return null
  return { teamId, keyId, privateKey, clientId: env.APPLE_BUNDLE_ID?.trim() || 'com.inactra.craftfootball' }
}

export function appleClientSecret(config: AppleKeyConfig, nowSeconds = Math.floor(Date.now() / 1000)): string {
  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString('base64url')
  const header = encode({ alg: 'ES256', kid: config.keyId })
  const claims = encode({ iss: config.teamId, iat: nowSeconds, exp: nowSeconds + 300, aud: APPLE_ORIGIN, sub: config.clientId })
  const signature = sign('sha256', Buffer.from(`${header}.${claims}`), {
    key: createPrivateKey(config.privateKey),
    dsaEncoding: 'ieee-p1363',
  })
  return `${header}.${claims}.${signature.toString('base64url')}`
}

/** `sub` from an id_token received straight from Apple over TLS. */
function subjectOf(idToken: string): string | null {
  try {
    const claims = JSON.parse(Buffer.from(idToken.split('.')[1] ?? '', 'base64url').toString('utf8'))
    return typeof claims.sub === 'string' ? claims.sub : null
  } catch {
    return null
  }
}

function postForm(path: string, fields: Record<string, string>): Promise<Response> {
  return fetch(`${APPLE_ORIGIN}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(fields).toString(),
  })
}

/** Throws unless Apple confirmed the code is this user's and dropped the access. */
export async function revokeAppleAccess(authorizationCode: string, expectedSubject: string, config: AppleKeyConfig): Promise<void> {
  const credentials = { client_id: config.clientId, client_secret: appleClientSecret(config) }
  const exchanged = await postForm('/auth/token', { ...credentials, code: authorizationCode, grant_type: 'authorization_code' })
  const tokens = (await exchanged.json().catch(() => ({}))) as { refresh_token?: string; id_token?: string }
  if (!exchanged.ok || !tokens.refresh_token || !tokens.id_token) throw new Error('Apple did not accept the code')
  if (subjectOf(tokens.id_token) !== expectedSubject) throw new Error('The code belongs to a different Apple ID')
  const revoked = await postForm('/auth/revoke', { ...credentials, token: tokens.refresh_token, token_type_hint: 'refresh_token' })
  if (!revoked.ok) throw new Error('Apple did not revoke access')
}
