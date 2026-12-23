import type { Metadata } from 'next'
import { GuideCard } from '@/components/guides/GuideCard'
import { GUIDES } from '@/components/guides/guides'
import { FinalCta } from '@/components/landing/FinalCta'
import { CONTAINER, Label } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const TITLE = 'Guides for 5-a-side organisers'
const DESCRIPTION =
  'Short, practical guides to running a weekly 5-a-side game: picking fair teams, collecting the money and filling the gaps when people drop out.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/guides' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'Craft Football',
    url: '/guides',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Craft Football' }],
  },
}

export default function GuidesPage() {
  return (
    <main>
      <div className={cn(CONTAINER, 'pb-[52px] pt-10 sm:pb-[88px] sm:pt-[76px]')}>
        <Label className="text-[#bef264]">Guides for organisers</Label>
        <h1 className="mt-4 max-w-[600px] text-balance text-[42px] font-bold leading-[.98] tracking-[-.035em] text-[#f4f9ff] sm:text-[60px] lg:text-[72px]">
          Run a better weekly game.
        </h1>
        <p className="mt-5 max-w-[600px] text-pretty font-inter-body text-[17px] leading-[1.65] text-[#a9bfd9] sm:text-[19px]">
          Short, practical guides for whoever books the pitch, picks the teams and chases the money.
        </p>
        <div className="mt-[34px] grid gap-5 sm:mt-[52px] lg:grid-cols-3">
          {GUIDES.map((guide) => <GuideCard key={guide.slug} guide={guide} />)}
        </div>
      </div>
      <FinalCta />
    </main>
  )
}
