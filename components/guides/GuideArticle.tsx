import Link from 'next/link'
import { GuideCard } from '@/components/guides/GuideCard'
import { GUIDES } from '@/components/guides/guides'
import type { Guide } from '@/components/guides/types'
import { CONTAINER, Label, PRIMARY_CTA } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

/** 'If it is one-sided by half-time' → 'if-it-is-one-sided-by-half-time' */
const anchor = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, '-')

export function GuideArticle({ guide }: { guide: Guide }) {
  // Keeps "5-a-side" on one line: browsers break at its hyphens.
  const [before, after] = guide.title.split('5-a-side')

  return (
    <main>
      <div className={cn(CONTAINER, 'pb-8 pt-6 sm:pb-[52px] sm:pt-14')}>
        <Link href="/guides" className="inline-flex h-11 items-center font-inter-body text-[15px] text-[#8ba4c4] hover:text-[#eaf2ff]">
          ← All guides
        </Link>
        <Label className={cn('mt-2.5', guide.topicClass)}>{guide.topic}</Label>
        <h1 className="mt-3 max-w-[900px] text-balance text-[38px] font-bold leading-none tracking-[-.035em] text-[#f4f9ff] sm:text-[52px] lg:text-[64px]">
          {before}<span className="whitespace-nowrap">5-a-side</span>{after}
        </h1>
        <p className="mt-[18px] max-w-[680px] text-pretty font-inter-body text-lg leading-[1.6] text-[#cfe0f4] sm:mt-6 sm:text-xl">
          {guide.intro}
        </p>
      </div>

      <div className="border-t border-[#17263c]">
        <div className={cn(CONTAINER, 'grid gap-8 pb-12 pt-7 lg:grid-cols-[250px_minmax(0,1fr)] lg:gap-[90px] lg:pb-20 lg:pt-12')}>
          <nav aria-labelledby="in-this-guide">
            <h2 id="in-this-guide" className="font-plex text-xs font-semibold uppercase tracking-[.1em] text-[#8ba4c4]">In this guide</h2>
            <ul className="mt-2 divide-y divide-[#17263c] border-t border-[#17263c]">
              {guide.sections.map(({ title }) => (
                <li key={title}>
                  <a href={`#${anchor(title)}`} className="flex min-h-11 items-center py-2 font-inter-body text-sm leading-[1.4] text-[#cfe0f4] hover:text-white">
                    {title}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <article className="min-w-0 max-w-2xl">
            <div className="flex flex-col gap-10 sm:gap-12">
              {guide.sections.map(({ title, body }) => (
                <section key={title} id={anchor(title)} className="flex flex-col gap-[18px]">
                  <h2 className="text-balance text-[25px] font-bold leading-[1.15] tracking-[-.025em] text-[#f4f9ff] sm:text-[31px]">{title}</h2>
                  {body}
                </section>
              ))}
            </div>
            <section className="mt-[52px] rounded-xl bg-[#38bdf8] px-5 py-[26px] sm:p-9">
              <h2 className="text-balance text-[27px] font-bold leading-[1.08] tracking-[-.03em] text-[#05101d] sm:text-[34px]">{guide.cta.title}</h2>
              <p className="mb-[22px] mt-3 font-inter-body text-base leading-[1.6] text-[#0b2a3f]">{guide.cta.body}</p>
              <Link href="/new" className={cn(PRIMARY_CTA, 'h-[52px] bg-[#05101d] px-[26px] text-[15px] text-[#f4f9ff] hover:bg-[#101d31]')}>
                Start your league
              </Link>
            </section>
          </article>
        </div>
      </div>

      <aside aria-labelledby="more-guides" className="border-y border-[#17263c] bg-[#080f1b]">
        <div className={cn(CONTAINER, 'py-9 sm:py-14')}>
          <p id="more-guides" className="text-[25px] font-bold tracking-[-.025em] text-[#f4f9ff] sm:text-[31px]">More guides</p>
          <div className="mt-[22px] grid gap-4 md:grid-cols-2">
            {GUIDES.filter((other) => other.slug !== guide.slug).map((other) => <GuideCard key={other.slug} guide={other} />)}
          </div>
        </div>
      </aside>
    </main>
  )
}
