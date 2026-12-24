// Google and Apple sign-in from the browser. Both leave the site and come back
// through /auth/callback, which creates the profile. Each call returns an error
// message for the screen, or null while the browser is leaving.
import { createClient } from '@/lib/supabase/client'
import type { SocialProvider } from '@/lib/socialProviders'

function callbackUrl(redirect: string): string {
  return `${window.location.origin}/auth/callback?redirect=${encodeURIComponent(redirect)}`
}

export async function signInWithProvider(provider: SocialProvider, redirect: string): Promise<string | null> {
  const { error } = await createClient().auth.signInWithOAuth({ provider, options: { redirectTo: callbackUrl(redirect) } })
  return error?.message ?? null
}

/** Adds a provider to the signed-in account, so either way in reaches the same leagues. */
export async function linkProvider(provider: SocialProvider): Promise<string | null> {
  const { error } = await createClient().auth.linkIdentity({ provider, options: { redirectTo: callbackUrl('/settings') } })
  return error?.message ?? null
}

/** The providers already on the signed-in account. */
export async function linkedProviders(): Promise<string[]> {
  const { data } = await createClient().auth.getUserIdentities()
  return (data?.identities ?? []).map((i) => i.provider)
}
