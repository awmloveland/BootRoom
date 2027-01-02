import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactForm } from '@/components/ContactForm'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { CONTAINER } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const TITLE = 'Support'
const DESCRIPTION = 'Help with Craft Football on the web, iPhone and Android.'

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
            For help running your game, read the <Link href="/guides" className={LINK}>organiser guides</Link>.
          </p>
          <ContactForm />
          <section id="delete-account" className="mt-6 flex scroll-mt-24 flex-col gap-4">
            <h2 className="text-2xl font-bold tracking-[-.02em] text-[#f4f9ff]">Delete your Craft Football account</h2>
            <ol className={cn(TEXT, 'list-decimal space-y-1 pl-5')}>
              <li>In the app, log in and tap your initials, then your name. On the web, open <Link href="/settings" className={LINK}>your settings</Link>.</li>
              <li>Choose Delete account.</li>
              <li>Confirm. Your account is deleted straight away, and this can&apos;t be undone.</li>
            </ol>
            <p className={TEXT}>
              <strong className="font-semibold text-[#f4f9ff]">What is deleted:</strong> your login, name and email address on
              your account, your league memberships and join requests, and your link to a player.
            </p>
            <p className={TEXT}>
              <strong className="font-semibold text-[#f4f9ff]">What stays:</strong> leagues you created, and your player name in
              your league&apos;s line-ups, results and payment records. These stay for as long as the league does. Ask the
              league&apos;s organiser if you want your name changed.
            </p>
            <p className={TEXT}>Can&apos;t log in? Send us a message above and we will help.</p>
          </section>
        </div>
      </main>
      <LandingFooter />
    </>
  )
}
