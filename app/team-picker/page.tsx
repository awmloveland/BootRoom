import type { Metadata } from 'next'
import { TeamPicker } from '@/components/team-picker/TeamPicker'
import { CONTAINER, SectionHeading } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const TITLE = 'Free 5-a-side team picker, no sign-up'
const DESCRIPTION =
  'Paste in who is playing and get two even teams for 5, 6 or 7-a-side. Keepers kept apart, strong players shared out, ready for the group chat.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/team-picker' },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    siteName: 'Craft Football',
    url: '/team-picker',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Craft Football' }],
  },
}

const HOW = [
  { title: 'Keepers go on opposite sides', copy: 'Mark two goalkeepers and each team gets one.', line: 'border-[#a78bfa]' },
  { title: 'Strong players are shared out', copy: 'Mark who is above or below average and both teams end up with a similar mix.', line: 'border-[#38bdf8]' },
  { title: 'Odd numbers are fine', copy: 'One team gets an extra player, and the smaller side gets the stronger ones.', line: 'border-[#bef264]' },
]

const FAQS = [
  { q: 'Do I need an account?', a: 'No. Paste your list, pick the teams and send them. You only need an account to save your players as a league.' },
  { q: 'What happens to the names I paste?', a: 'They stay in your browser. Nothing is saved unless you start a league.' },
  { q: 'Is it random?', a: 'No. It compares the possible splits and offers up to five of the most even ones.' },
  { q: 'Can I change the teams?', a: 'Yes. Tap one player, then another on the other team, and they swap sides.' },
]

/** The free team picker: a public page people can find by searching, no account needed. */
export default function TeamPickerPage() {
  return (
    <main>
      <TeamPicker />
      <section className={cn(CONTAINER, 'pt-12 sm:pt-16')}>
        <SectionHeading>How it picks fair teams</SectionHeading>
        <div className="mt-7 grid gap-3.5 md:grid-cols-3">
          {HOW.map((item) => (
            <div key={item.title} className={cn('border-t-2 bg-[#0a1421] px-[22px] pb-6 pt-[22px]', item.line)}>
              <h3 className="text-[19px] font-bold tracking-[-.02em] text-[#f4f9ff]">{item.title}</h3>
              <p className="mt-2 text-pretty font-inter-body text-[15px] leading-[1.6] text-[#8ba4c4]">{item.copy}</p>
            </div>
          ))}
        </div>
      </section>
      <section className={cn(CONTAINER, 'grid items-start gap-7 py-14 sm:py-[72px] lg:grid-cols-[.7fr_1.3fr] lg:gap-14')}>
        <SectionHeading>Before you ask.</SectionHeading>
        <div className="divide-y divide-[#17263c] border-t border-[#17263c]">
          {FAQS.map((faq) => (
            <div key={faq.q} className="py-5">
              <h3 className="text-lg font-bold tracking-[-.02em] text-[#f4f9ff]">{faq.q}</h3>
              <p className="mt-2 text-pretty font-inter-body text-[15px] leading-[1.6] text-[#8ba4c4]">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  )
}
