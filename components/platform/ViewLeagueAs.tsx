// components/platform/ViewLeagueAs.tsx
'use client'

import { useState } from 'react'
import { ChevronRight, Globe, ShieldCheck, User } from 'lucide-react'
import { CARD } from '@/components/platform/ui'
import { startViewAs } from '@/lib/leagueApi'
import { cn } from '@/lib/utils'
import type { VisibilityTier } from '@/lib/roles'

const VIEWS: { as: VisibilityTier; label: string; who: string; Icon: typeof Globe }[] = [
  { as: 'public', label: 'Public', who: 'Signed out', Icon: Globe },
  { as: 'member', label: 'Member', who: 'Has joined', Icon: User },
  { as: 'admin', label: 'Admin', who: 'Organiser', Icon: ShieldCheck },
]

/** Opens a league as one of its three audiences sees it, view only (lib/viewAs.ts). */
export function ViewLeagueAs({ id, slug }: { id: string; slug: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function open(as: VisibilityTier) {
    setBusy(true)
    setError(null)
    try {
      await startViewAs(id, as)
      // A full load, so no page kept from before the switch is shown.
      window.location.assign(`/${slug}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the league. Try again.')
      setBusy(false)
    }
  }

  return (
    <>
      <div className={cn(CARD, 'grid grid-cols-3 divide-x divide-[#17263c]')}>
        {VIEWS.map(({ as, label, who, Icon }) => (
          <button
            key={as}
            type="button"
            disabled={busy}
            onClick={() => open(as)}
            aria-label={`View as ${as}`}
            className="group flex items-center gap-3 px-3 py-3.5 text-left transition-colors hover:bg-[#101d31] focus-visible:bg-[#101d31] focus-visible:outline-none disabled:opacity-50 sm:px-4"
          >
            <Icon className="hidden size-4 shrink-0 text-[#38bdf8] sm:block" />
            <span className="min-w-0 flex-1">
              <span className="block text-[15px] font-bold tracking-[-.02em] text-[#f4f9ff]">{label}</span>
              <span className="mt-0.5 block font-inter-body text-xs text-[#8ba4c4]">{who}</span>
            </span>
            <ChevronRight className="size-4 shrink-0 text-[#6f88a8] group-hover:text-[#38bdf8]" />
          </button>
        ))}
      </div>
      <p role={error ? 'alert' : undefined} className={cn('mt-2 font-inter-body text-xs', error ? 'text-[#e2686f]' : 'text-[#6f88a8]')}>
        {error ?? 'View only, for up to an hour. Each visit is logged.'}
      </p>
    </>
  )
}
