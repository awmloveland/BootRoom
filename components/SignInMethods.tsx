'use client'

import { useEffect, useState } from 'react'
import { PROVIDER_NAMES, socialProviders, type SocialProvider } from '@/lib/socialProviders'

const oauth = () => import('@/lib/supabase/oauth')

/** Account page card for connecting Apple or Google to this account. */
export function SignInMethods() {
  const providers = socialProviders()
  const [linked, setLinked] = useState<string[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const enabled = providers.length > 0

  useEffect(() => {
    if (enabled) oauth().then((o) => o.linkedProviders()).then(setLinked).catch(() => setLinked([]))
  }, [enabled])

  if (!enabled) return null

  async function connect(provider: SocialProvider) {
    setError(null)
    setError(await (await oauth()).linkProvider(provider))
  }

  return (
    <div className="mb-6 overflow-hidden rounded-xl border border-[#1b2c46] bg-[#0a1421]">
      <div className="border-b border-[#1b2c46] px-4 py-3">
        <p className="text-sm font-medium text-[#dff1ff]">Sign-in methods</p>
      </div>
      <div className="divide-y divide-[#1b2c46]">
        <p className="px-4 py-3 text-xs text-[#6f88a8]">An emailed code always works. Connect another way in below.</p>
        {providers.map((provider) => (
          <div key={provider} className="flex items-center justify-between gap-4 px-4 py-3">
            <p className="text-sm text-[#cfe0f4]">{PROVIDER_NAMES[provider]}</p>
            {linked?.includes(provider) ? (
              <span className="text-xs text-[#bef264]">Connected</span>
            ) : (
              <button
                type="button"
                disabled={linked === null}
                onClick={() => connect(provider)}
                className="rounded-lg border border-[#223a5c] px-3 py-1.5 text-xs text-[#dff1ff] transition-colors hover:border-[#38bdf8] disabled:opacity-50"
              >
                Connect
              </button>
            )}
          </div>
        ))}
      </div>
      {error && <p role="alert" className="px-4 pb-3 text-sm text-[#e2686f]">{error}</p>}
    </div>
  )
}
