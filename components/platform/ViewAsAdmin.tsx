// components/platform/ViewAsAdmin.tsx
'use client'

import { useState } from 'react'
import { Eye } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { startViewAs } from '@/lib/leagueApi'

/** Opens a league as its admins see it, view only. Every press is logged. */
export function ViewAsAdmin({ id, name, slug }: { id: string; name: string; slug: string }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function open() {
    setBusy(true)
    setError(null)
    try {
      await startViewAs(id)
      // A full load, so no page kept from before the switch is shown.
      window.location.assign(`/${slug}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not open the league. Try again.')
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button variant="outline" size="xs" className="gap-2" disabled={busy} onClick={open} aria-label={`View ${name} as admin`}>
        <Eye className="size-3.5" />
        View as admin
      </Button>
      {error && <p role="alert" className="font-inter-body text-xs text-[#e2686f]">{error}</p>}
    </div>
  )
}
