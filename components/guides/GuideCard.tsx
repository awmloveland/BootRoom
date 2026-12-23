import Link from 'next/link'
import type { Guide } from '@/components/guides/types'
import { CARD, Label } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

export function GuideCard({ guide }: { guide: Guide }) {
  return (
    <Link href={`/guides/${guide.slug}`} className={cn(CARD, 'flex flex-col shadow-none transition-colors hover:border-[#2c4a72]')}>
      <div aria-hidden="true" className="flex flex-col justify-center border-b border-[#1b2c46] bg-[#0c1728] px-5 py-[22px] sm:min-h-[150px]">
        {guide.picture}
      </div>
      <div className="px-5 pb-[26px] pt-[22px]">
        <Label className={guide.topicClass}>{guide.topic}</Label>
        <h2 className="mt-2.5 text-balance text-[23px] font-bold leading-[1.2] tracking-[-.025em] text-[#f4f9ff]">{guide.title}</h2>
        <p className="mt-2.5 font-inter-body text-[15px] leading-[1.6] text-[#8ba4c4]">{guide.summary}</p>
      </div>
    </Link>
  )
}
