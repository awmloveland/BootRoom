import Link from 'next/link'
import { getAuthAndRole, getGameBySlug } from '@/lib/fetchers'
import { resolveVisibilityTier } from '@/lib/roles'
import { cn } from '@/lib/utils'
import { PRIMARY_CTA } from '@/components/landing/ui'

/**
 * Closes every league page with an invitation to start a league. Only for people
 * outside this league, signed in or not, so its own members never see it.
 */
export async function StartLeagueBanner({ slug }: { slug: string }) {
  const game = await getGameBySlug(slug)
  if (!game) return null

  const { userRole } = await getAuthAndRole(game.id)
  if (resolveVisibilityTier(userRole) !== 'public') return null

  return (
    <section className="mt-6 flex flex-col justify-between gap-5 rounded-xl bg-[#38bdf8] px-5 py-7 sm:flex-row sm:items-center sm:gap-7 sm:px-8 sm:py-9">
      <div>
        <h2 className="text-[30px] font-bold leading-none tracking-[-.04em] text-[#05101d] sm:text-[32px]">
          Run your own game?
        </h2>
        <p className="mt-2.5 text-pretty font-inter-body text-sm leading-normal text-[#0b2a3f]">
          Fair teams, results and tables for your league. Free while in beta.
        </p>
      </div>
      <Link
        href="/new"
        className={cn(PRIMARY_CTA, 'h-12 shrink-0 bg-[#05101d] px-[22px] text-[15px] text-[#f4f9ff] hover:bg-[#101d31]')}
      >
        Start a league
      </Link>
    </section>
  )
}
