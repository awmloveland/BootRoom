// app/platform/usage/page.tsx
// How people use the site, for platform admins. Gated in the page, like /platform.
export const dynamic = 'force-dynamic'

import { Suspense } from 'react'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { getUser } from '@/lib/fetchers'
import { isPlatformAdmin } from '@/lib/platform'
import { PlatformHeader } from '@/components/platform/PlatformHeader'
import { CARD } from '@/components/platform/ui'
import { UsageSummary } from '@/components/platform/UsageSummary'
import { cn } from '@/lib/utils'

export const metadata: Metadata = { title: 'Platform usage' }

export default async function PlatformUsagePage() {
  const user = await getUser()
  if (!user || !isPlatformAdmin(user.id)) notFound()

  return (
    <main className="px-4 pb-14 pt-9 sm:px-6">
      <div className="mx-auto w-full max-w-2xl">
        <PlatformHeader active="usage" />
        <div className="mt-6">
          <Suspense
            fallback={
              <p className={cn(CARD, 'px-4 py-3 font-inter-body text-[13px] text-[#8ba4c4]')}>Loading from PostHog…</p>
            }
          >
            <UsageSummary />
          </Suspense>
        </div>
      </div>
    </main>
  )
}
