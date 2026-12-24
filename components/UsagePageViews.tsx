'use client'

import { useEffect } from 'react'
import { useParams, usePathname } from 'next/navigation'
import { trackPageView } from '@/lib/usage'
import type { VisibilityTier } from '@/lib/roles'

/**
 * Counts a page view on every navigation. The root layout renders it for the
 * whole site; the league layout renders it again with the viewer's tier, so
 * the root one leaves league pages to that.
 */
export function UsagePageViews({ audience }: { audience?: VisibilityTier }) {
  const pathname = usePathname()
  const inLeague = 'slug' in (useParams() ?? {})

  useEffect(() => {
    if (inLeague === (audience !== undefined) && !/^\/platform(\/|$)/.test(pathname)) trackPageView(pathname, audience)
  }, [pathname, inLeague, audience])

  return null
}
