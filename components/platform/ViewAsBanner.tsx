// components/platform/ViewAsBanner.tsx
'use client'

import { useState } from 'react'
import { Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { stopViewAs } from '@/lib/leagueApi'
import type { VisibilityTier } from '@/lib/roles'

const TITLE: Record<VisibilityTier, string> = {
  public: 'Viewing as the public.',
  member: 'Viewing as a member.',
  admin: 'Viewing as an admin.',
}

/** Shown on every page of a league to the platform admin viewing it, and to nobody else. */
export function ViewAsBanner({ leagueId, as }: { leagueId: string; as: VisibilityTier }) {
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function stop() {
    setBusy(true)
    setFailed(false)
    try {
      await stopViewAs(leagueId)
      window.location.assign(`/platform/${leagueId}`)
    } catch {
      setFailed(true)
      setBusy(false)
    }
  }

  return (
    <aside aria-label="View only" className="sticky bottom-0 z-40 border-t border-[#fbbf24]/40 bg-[#0c1728] px-4 py-2.5 sm:px-6">
      <div className="mx-auto flex max-w-2xl items-center gap-3">
        <Eye className="size-4 shrink-0 text-[#fbbf24]" />
        <p className="min-w-0 flex-1 font-inter-body text-[13px] leading-[1.4] text-[#f4f9ff]">
          <span className="font-semibold">{TITLE[as]}</span>{' '}
          <span role={failed ? 'alert' : undefined} className="text-[#8ba4c4]">
            {failed ? 'Could not stop. Try again.' : 'You can look, but not change anything.'}
          </span>
        </p>
        <Button variant="outline" size="xs" className="shrink-0" disabled={busy} onClick={stop}>
          Stop viewing
        </Button>
      </div>
    </aside>
  )
}
