'use client'

import { useState } from 'react'
import { PROVIDER_NAMES, socialProviders, type SocialProvider } from '@/lib/socialProviders'
import { cn } from '@/lib/utils'

/** "Continue with Apple / Google", or nothing while neither is set up. */
export function SocialSignIn({ redirect, onStart, className }: { redirect: string; onStart?: () => void; className?: string }) {
  const [busy, setBusy] = useState<SocialProvider | null>(null)
  const [error, setError] = useState<string | null>(null)
  const providers = socialProviders()
  if (providers.length === 0) return null

  async function go(provider: SocialProvider) {
    setBusy(provider)
    setError(null)
    onStart?.()
    const { signInWithProvider } = await import('@/lib/supabase/oauth')
    const err = await signInWithProvider(provider, redirect)
    if (err) {
      setError(err)
      setBusy(null)
    }
  }

  return (
    <div className={cn('space-y-2', className)}>
      {providers.map((provider) => (
        <button
          key={provider}
          type="button"
          disabled={busy !== null}
          onClick={() => go(provider)}
          className="w-full rounded-lg border border-[#223a5c] bg-[#f4f9ff] px-4 py-2 font-bold text-[#05101d] transition-colors hover:bg-white disabled:opacity-50"
        >
          {busy === provider ? 'Opening…' : `Continue with ${PROVIDER_NAMES[provider]}`}
        </button>
      ))}
      <p className="text-center text-xs text-[#6f88a8]">Already in a league? Use the same email as before.</p>
      {error && <p role="alert" className="text-center text-sm text-[#e2686f]">{error}</p>}
    </div>
  )
}
