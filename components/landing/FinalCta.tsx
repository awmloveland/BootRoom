import Link from 'next/link'
import { cn } from '@/lib/utils'
import { CONTAINER, PRIMARY_CTA } from '@/components/landing/ui'

export function FinalCta() {
  return (
    <section className="bg-[#38bdf8]">
      <div className={cn(CONTAINER, 'flex flex-col items-start justify-between gap-7 py-12 md:flex-row md:items-center md:gap-12 lg:py-20')}>
        <div>
          <h2 className="text-balance text-4xl font-bold leading-[.98] tracking-[-.04em] text-[#05101d] sm:text-5xl min-[75rem]:text-[64px]">
            Your next game is this week.
          </h2>
          <p className="mt-3.5 font-inter-body text-base leading-[1.6] text-[#0b2a3f]">
            Free while in beta. Add your players tonight and pick the teams tomorrow.
          </p>
        </div>
        <Link href="/new" className={cn(PRIMARY_CTA, 'h-[58px] shrink-0 bg-[#05101d] px-8 text-[17px] text-[#f4f9ff] hover:bg-[#101d31]')}>
          Start your league
        </Link>
      </div>
    </section>
  )
}
