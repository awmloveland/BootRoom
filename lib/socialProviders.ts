// lib/socialProviders.ts
// Which "Continue with" buttons to show. NEXT_PUBLIC_SOCIAL_SIGN_IN lists the
// providers that are set up in Supabase, e.g. "apple,google". Unset, the site
// offers email codes only.
export type SocialProvider = 'apple' | 'google'

export const PROVIDER_NAMES: Record<SocialProvider, string> = { apple: 'Apple', google: 'Google' }

export function socialProviders(value = process.env.NEXT_PUBLIC_SOCIAL_SIGN_IN): SocialProvider[] {
  const listed = (value ?? '').split(',').map((p) => p.trim().toLowerCase())
  return (['apple', 'google'] as const).filter((p) => listed.includes(p))
}
