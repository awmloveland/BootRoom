import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactForm } from '@/components/ContactForm'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { CONTAINER } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const TITLE = 'Support'
const DESCRIPTION = 'Help with Craft Football on the web and on iPhone.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/support' },
}

const TEXT = 'font-inter-body text-base leading-[1.65] text-[#a9bfd9]'
const LINK = 'text-[#38bdf8] hover:text-[#7dd3fc]'

export default function SupportPage() {
  return (
    <>
      <main className={cn(CONTAINER, 'pb-16 pt-10 sm:pt-[76px]')}>
        <div className="mx-auto flex max-w-2xl flex-col gap-5">
          <h1 className="text-[42px] font-bold leading-[.98] tracking-[-.035em] text-[#f4f9ff] sm:text-[60px]">Support</h1>
          <p className={TEXT}>
            Stuck, found a bug or want to report a league? Send us a message and we will reply by email.
          </p>
          <p className={TEXT}>
            For help running your game, read the <Link href="/guides" className={LINK}>organiser guides</Link>. You can
            delete your account in <Link href="/settings" className={LINK}>your settings</Link>, on the web or in the app.
          </p>
          <ContactForm />
        </div>
      </main>
      <LandingFooter />
    </>
  )
}
