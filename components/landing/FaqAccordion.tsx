'use client'

import { useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { CONTAINER, SectionHeading } from '@/components/landing/ui'

const FAQS = [
  {
    q: 'Will it cost anything?',
    a: 'No. Craft Football is free while it is in beta.',
  },
  {
    q: 'Does the whole group need accounts?',
    a: 'No, only people who want to log in. An admin can record everything, and anyone with the league link can see results and players without an account.',
  },
  {
    q: 'What is public and what is private?',
    a: 'Results and players are public. Season tables and records are for signed-in members of your league, and pitch fees are only for its admins.',
  },
  {
    q: 'Can people pay me through it?',
    a: 'No. It keeps track of who has paid and who still owes. The money goes to you however it does now.',
  },
  {
    q: 'We rotate 5s, 6s and 7s. Is that fine?',
    a: 'Completely. The format is recorded per week, and the stats do not mind.',
  },
  {
    q: 'I play in more than one league. Can I use one account?',
    a: 'Yes. Join or start as many as you like and switch between them from the menu.',
  },
]

export function FaqAccordion() {
  const [openIndex, setOpenIndex] = useState(0)

  return (
    <section id="faq" className={cn(CONTAINER, 'grid scroll-mt-[110px] items-start gap-7 py-12 sm:py-16 lg:grid-cols-[.7fr_1.3fr] lg:gap-14 lg:py-24')}>
      <SectionHeading>Before you ask.</SectionHeading>
      <div className="divide-y divide-[#17263c] border-y border-[#17263c]">
        {FAQS.map((faq, i) => {
          const open = openIndex === i
          const Icon = open ? Minus : Plus
          return (
            <div key={faq.q}>
              <button
                type="button"
                onClick={() => setOpenIndex(open ? -1 : i)}
                aria-expanded={open}
                className="flex w-full cursor-pointer items-center justify-between gap-5 py-5 text-left text-lg font-bold leading-[1.3] tracking-[-.02em] text-[#f4f9ff]"
              >
                {faq.q}
                <Icon aria-hidden="true" className="size-4 shrink-0 text-[#8ba4c4]" />
              </button>
              {/* Closed answers stay in the HTML, so search engines can read them */}
              <p hidden={!open} className="pb-[22px] pr-10 font-inter-body text-[15px] leading-[1.65] text-[#8ba4c4]">{faq.a}</p>
            </div>
          )
        })}
      </div>
    </section>
  )
}
