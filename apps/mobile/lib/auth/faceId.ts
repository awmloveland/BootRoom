// Logging in with Face ID, Touch ID or an Android fingerprint or face. Supabase
// calls this a passkey: the phone keeps a key it only uses once it has checked
// your face or finger, and Supabase holds the matching public half.
import AsyncStorage from '@react-native-async-storage/async-storage'
import { isAuthRetryableFetchError, type AuthError } from '@supabase/supabase-js'
import * as LocalAuthentication from 'expo-local-authentication'
import { useEffect, useState } from 'react'
import { Platform } from 'react-native'
import { Passkey } from 'react-native-passkey'
import { supabase } from '../supabase'

/** What this phone calls it, and the words around that name. */
export interface FaceKind { face: boolean; name: string; use: string; logIn: string; offer: string }

const ios = (name: string, face: boolean, part: string): FaceKind => ({
  face, name, use: `Use ${name}`, logIn: `Log in with ${name}`,
  offer: `Log in with ${name} instead of waiting for an email. Your ${part} never leaves your phone.`,
})
const ANDROID: FaceKind = {
  face: false, name: 'Fingerprint or face', use: 'Use fingerprint or face', logIn: 'Log in with fingerprint or face',
  offer: 'Log in with your fingerprint or face instead of waiting for an email. They never leave your phone.',
}

let on = false
/**
 * Whether passkeys are switched on in Supabase. Until they are, a released app
 * shows nothing of this, so the code can ship first. Development builds always show it.
 */
async function switchedOn(): Promise<boolean> {
  if (on || __DEV__) return true
  const { error } = await supabase.auth.passkey.startAuthentication()
  if (!error) on = true
  return String(error?.code) !== 'passkey_disabled'
}

/** Null on a phone that has none or has not set it up, and while it is switched off for everyone. */
export async function faceKind(): Promise<FaceKind | null> {
  try {
    if (!Passkey.isSupported() || !(await LocalAuthentication.isEnrolledAsync())) return null
    if (!(await switchedOn())) return null
    if (Platform.OS !== 'ios') return ANDROID
    const types = await LocalAuthentication.supportedAuthenticationTypesAsync()
    return types.includes(LocalAuthentication.AuthenticationType.FACIAL_RECOGNITION) ? ios('Face ID', true, 'face') : ios('Touch ID', false, 'fingerprint')
  } catch {
    return null
  }
}

export function useFaceKind(): FaceKind | null {
  const [kind, setKind] = useState<FaceKind | null>(null)
  useEffect(() => { faceKind().then(setKind) }, [])
  return kind
}

// The website address and id of the key this phone saved, so the log in page knows to show its button.
// It outlives logging out, which is when it is needed.
const SAVED = 'face-id'
export const savedHere = () => AsyncStorage.getItem(SAVED).catch(() => null)
const remember = (rpId = '', id = '') => AsyncStorage.setItem(SAVED, `${rpId} ${id}`).catch(() => {})
const forget = () => AsyncStorage.removeItem(SAVED).catch(() => {})

/** Hides a key that no longer works from the phone's own list. Does nothing before iOS 26. */
const hide = (rpId: string, credentialId: string) => Passkey.signalUnknownCredential({ rpId, credentialId }).catch(() => {})

const nativeError = (err: unknown) => (err as { error?: string } | null)?.error
const message = (error: Error & { code?: string }, otherwise: string) => {
  if (isAuthRetryableFetchError(error)) return 'No connection. Check your signal and try again.'
  return String(error.code) === 'passkey_disabled' ? 'Not switched on yet. Use an emailed code.' : otherwise
}

export type FaceResult = { done: true } | { done: false; error: string | null }
const failed = (error: string | null): FaceResult => ({ done: false, error })

/** Saves a key on this phone for whoever is signed in. Closing the phone's prompt is not an error. */
export async function turnOn(kind: FaceKind): Promise<FaceResult> {
  const problem = `Could not turn on ${kind.face ? kind.name : 'this'}. Try again.`
  try {
    const { data, error } = await supabase.auth.passkey.startRegistration()
    if (error) return failed(message(error, problem))
    const credential = await Passkey.createPlatformKey(data.options as Parameters<typeof Passkey.createPlatformKey>[0])
    const saved = await supabase.auth.passkey.verifyRegistration({ challengeId: data.challenge_id, credential: credential as never })
    if (saved.error) {
      await hide(data.options.rp.id ?? '', credential.id)
      return failed(message(saved.error, problem))
    }
    await remember(data.options.rp.id, credential.id)
    // Only a label for Your details, so it can fail quietly.
    await supabase.auth.passkey.update({ passkeyId: saved.data.id, friendlyName: kind.name }).catch(() => {})
    return { done: true }
  } catch (err) {
    const code = nativeError(err)
    // Already saved here, or on another of their phones that shares its passwords with this one.
    if (code === 'CredentialAlreadyExists') {
      await remember()
      return { done: true }
    }
    return failed(code === 'UserCancelled' ? null : problem)
  }
}

/**
 * Logs in with a key saved on this phone. Shows nothing at all when there is none.
 * `used` means they got past the phone's prompt, so a failure needs explaining. `wanted` is asked just before the phone's prompt would appear, in case they have moved on.
 */
export async function logInWithFace(wanted: () => boolean): Promise<FaceResult & { none?: boolean; closed?: boolean; used?: boolean }> {
  const problem = 'That didn’t work. Try again, or use your email.'
  try {
    const { data, error } = await supabase.auth.passkey.startAuthentication()
    if (error) return failed(message(error, problem))
    if (!wanted()) return failed(null)
    const credential = await Passkey.getImmediate(data.options as Parameters<typeof Passkey.getImmediate>[0])
    const session = await supabase.auth.passkey.verifyAuthentication({ challengeId: data.challenge_id, credential: credential as never })
    if (session.error) {
      if (String(session.error.code) !== 'webauthn_credential_not_found') return { ...failed(message(session.error, problem)), used: true }
      await Promise.all([forget(), hide(data.options.rpId ?? '', credential.id)])
      return { ...failed('That was removed from your account. Use your email instead.'), none: true, used: true }
    }
    await remember(data.options.rpId, credential.id)
    return { done: true }
  } catch (err) {
    const code = nativeError(err)
    if (code === 'NoCredentials') {
      await forget()
      return { ...failed('Nothing is saved on this phone. Use your email instead.'), none: true }
    }
    if (code === 'UserCancelled') return { ...failed(null), closed: true }
    return failed(code === 'Aborted' ? null : problem)
  }
}

export const closePrompt = () => { try { Passkey.cancel() } catch { /* nothing was open */ } }

export interface SavedFace { id: string; name: string | null; added: string }

export async function savedFaces(): Promise<SavedFace[]> {
  const { data } = await supabase.auth.passkey.list()
  return (data ?? []).map((p) => ({ id: p.id, name: p.friendly_name || null, added: p.created_at }))
}

export async function removeFace(id: string, last: boolean): Promise<string | null> {
  const { error } = await supabase.auth.passkey.delete({ passkeyId: id })
  if (error) return message(error, 'Could not remove it. Try again.')
  // With several saved there is no telling which one is this phone's. Trying a removed one clears it up.
  if (last) {
    const [rpId, credentialId] = (await savedHere())?.split(' ') ?? []
    if (rpId && credentialId) await hide(rpId, credentialId)
    await forget()
  }
  return null
}

// ── When to offer it ─────────────────────────────────────────────────────────

const askedKey = (userId: string) => `face-id-asked:${userId}`

/** Once for each person on each phone, whatever they answer. */
export async function shouldOffer(userId: string): Promise<boolean> {
  const asked = await AsyncStorage.getItem(askedKey(userId)).catch(() => 'yes')
  return !asked && !!(await faceKind())
}
export const offered = (userId: string) => AsyncStorage.setItem(askedKey(userId), 'yes').catch(() => {})

// Straight after logging out, the log in page waits for a tap instead of logging them back in.
let leaving = false
export const loggedOut = () => { leaving = true }
export const loggedIn = () => { leaving = false }
export const justLoggedOut = () => leaving
