import { cn } from '@/lib/utils'
import { CONTAINER, SectionHeading } from '@/components/landing/ui'

const SKY = 'border-t-[#38bdf8]'
const VIOLET = 'border-t-[#a78bfa]'
const LIME = 'border-t-[#bef264]'

const FEATURES = [
  { href: '#teams', title: 'Fair teams', body: 'Tap in who is playing and get up to five even splits. Swap anyone you like.', accent: VIOLET },
  { href: '#results', title: 'Results', body: 'Who played, who won and by how much. Called-off weeks count too.', accent: SKY },
  { href: '#fees', title: 'Pitch fees', body: 'Who owes what, game by game, with a summary for the group chat.', accent: LIME },
  { href: '#stats', title: 'Player stats', body: 'Win rate, form, appearances, and who you win with.', accent: SKY },
  { href: '#seasons', title: 'Seasons', body: 'A champion every quarter, and one for the whole year.', accent: LIME },
  { href: '#results', title: 'Sharing', body: 'Teams, results and tables, sent with their own picture.', accent: VIOLET },
]

export function FeatureGrid() {
  return (
    <section id="features" className={cn(CONTAINER, 'scroll-mt-[110px] pt-14 lg:pt-[88px]')}>
      <SectionHeading>Everything your weekly game needs.</SectionHeading>
      <div className="mt-9 grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-[#17263c] bg-[#17263c] md:grid-cols-3">
        {FEATURES.map((feature) => (
          <a
            key={feature.title}
            href={feature.href}
            className={cn('block border-t-[3px] bg-[#0a1421] px-3.5 pb-[26px] pt-4 transition-colors hover:bg-[#0c1728] sm:px-[22px] sm:pt-6', feature.accent)}
          >
            <h3 className="text-[21px] font-bold tracking-[-.02em] text-[#f4f9ff]">{feature.title}</h3>
            <p className="mt-2 font-inter-body text-sm leading-[1.6] text-[#8ba4c4]">{feature.body}</p>
          </a>
        ))}
      </div>
    </section>
  )
}
