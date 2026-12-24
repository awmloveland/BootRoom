'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { GHOST_CTA } from '@/components/landing/ui'
import { isUsageOptedOut, setUsageOptOut } from '@/lib/usage'
import { cn } from '@/lib/utils'

const noChanges = () => () => {}

/** The privacy page's switch: leaves this browser out of the usage counts, or back in. */
export function UsageOptOut() {
  const saved = useSyncExternalStore(noChanges, isUsageOptedOut, () => false)
  const [choice, setChoice] = useState<boolean | null>(null)
  const [failed, setFailed] = useState(false)
  const optedOut = choice ?? saved

  function toggle() {
    const ok = setUsageOptOut(!optedOut)
    setFailed(!ok)
    if (ok) setChoice(!optedOut)
  }

  return (
    <div className="rounded-xl border border-[#1b2c46] bg-[#0a1421] p-5">
      <p role="status" className="font-inter-body text-base leading-[1.65] text-[#f4f9ff]">
        {optedOut ? 'This browser is not counted.' : 'This browser is counted.'}
      </p>
      <button type="button" onClick={toggle} className={cn(GHOST_CTA, 'mt-3.5 h-11 px-5 text-sm')}>
        {optedOut ? 'Count my visits again' : 'Do not count my visits'}
      </button>
      {failed && (
        <p role="alert" className="mt-3 font-inter-body text-[13px] text-[#e2686f]">
          Your browser would not save that choice. Check that it allows this site to store data.
        </p>
      )}
    </div>
  )
}

/** Opening /platform leaves that browser out, so the people running the site do not swamp the counts. */
export function LeaveOutThisBrowser() {
  useEffect(() => {
    setUsageOptOut(true)
  }, [])
  return null
}
