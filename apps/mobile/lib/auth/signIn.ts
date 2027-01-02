// The three ways in. Each returns an error to show, or null on success. A
// cancelled Apple or Google sheet is not an error worth showing.
import { GoogleSignin, isSuccessResponse } from '@react-native-google-signin/google-signin'
import { isAuthRetryableFetchError } from '@supabase/supabase-js'
import * as AppleAuthentication from 'expo-apple-authentication'
import * as Crypto from 'expo-crypto'
import { GOOGLE_IOS_CLIENT_ID, GOOGLE_WEB_CLIENT_ID } from '../env'
import { supabase } from '../supabase'

export async function claimProfile(): Promise<string | null> {
  const { error } = await supabase.rpc('claim_profile')
  return error ? `Profile setup failed: ${error.message}` : null
}

const NO_ACCOUNT = /user.not.found|no user|signups not allowed/i

/**
 * Sends a code to log in with, or with a name to make an account with. Like the
 * website (lib/supabase/otp.ts), logging in never says that an email has no account.
 */
export async function sendCode(email: string, name?: { first: string; last: string }): Promise<string | null> {
  const { error } = await supabase.auth.signInWithOtp({
    email,
    options: name
      ? { shouldCreateUser: true, data: { first_name: name.first, last_name: name.last, display_name: `${name.first} ${name.last}`.trim() } }
      : { shouldCreateUser: false },
  })
  return error && (name || !NO_ACCOUNT.test(error.message)) ? error.message : null
}

export const WRONG_CODE = 'That code is wrong or has run out. Try it again, or send a new one.'

export async function verifyCode(email: string, code: string): Promise<string | null> {
  const { error } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
  if (error) return isAuthRetryableFetchError(error) ? 'No connection. Check your signal and try again.' : WRONG_CODE
  return claimProfile()
}

export async function signInWithPassword(email: string, password: string): Promise<string | null> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  return error ? error.message : claimProfile()
}

/** Apple's identity token, or null when the person closed the sheet. */
async function appleCredential() {
  const raw = Crypto.randomUUID()
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw)
  try {
    const credential = await AppleAuthentication.signInAsync({
      requestedScopes: [
        AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
        AppleAuthentication.AppleAuthenticationScope.EMAIL,
      ],
      nonce: hashed,
    })
    return { credential, raw }
  } catch (err) {
    if ((err as { code?: string }).code === 'ERR_REQUEST_CANCELED') return null
    throw err
  }
}

/** A fresh code, which lets the server revoke Apple's access when the account is deleted. */
export async function appleAuthorizationCode(): Promise<string | null> {
  return (await appleCredential())?.credential.authorizationCode ?? null
}

async function googleToken(): Promise<string | null> {
  GoogleSignin.configure({ webClientId: GOOGLE_WEB_CLIENT_ID, iosClientId: GOOGLE_IOS_CLIENT_ID || undefined })
  const result = await GoogleSignin.signIn()
  if (!isSuccessResponse(result)) return null
  if (!result.data.idToken) throw new Error('Google did not return a token.')
  return result.data.idToken
}

/** `link` adds the provider to the signed-in account instead of signing in with it. */
export async function signInWithApple(link = false): Promise<string | null> {
  try {
    const apple = await appleCredential()
    if (!apple) return null
    const token = apple.credential.identityToken
    if (!token) return 'Apple did not return a token.'
    const input = { provider: 'apple' as const, token, nonce: apple.raw }
    const { error } = link ? await supabase.auth.linkIdentity(input) : await supabase.auth.signInWithIdToken(input)
    if (error) return error.message
    if (link) return null

    // Apple sends the name on the first authorisation only, so save it now,
    // and refresh the token so claim_profile can read it.
    const name = apple.credential.fullName
    const full = [name?.givenName, name?.familyName].filter(Boolean).join(' ')
    if (full) {
      await supabase.auth.updateUser({ data: { full_name: full } })
      await supabase.auth.refreshSession()
    }
    return claimProfile()
  } catch (err) {
    return err instanceof Error ? err.message : 'Apple sign-in failed.'
  }
}

export async function signInWithGoogle(link = false): Promise<string | null> {
  try {
    const token = await googleToken()
    if (!token) return null
    const input = { provider: 'google' as const, token }
    const { error } = link ? await supabase.auth.linkIdentity(input) : await supabase.auth.signInWithIdToken(input)
    if (error) return error.message
    return link ? null : claimProfile()
  } catch (err) {
    return err instanceof Error ? err.message : 'Google sign-in failed.'
  }
}
