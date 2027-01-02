import type { Metadata } from 'next'
import Link from 'next/link'
import { ContactForm } from '@/components/ContactForm'
import { LandingFooter } from '@/components/landing/LandingFooter'
import { CONTAINER, Label } from '@/components/landing/ui'
import { UsageOptOut } from '@/components/UsageOptOut'
import { cn } from '@/lib/utils'

const TITLE = 'Privacy'
const DESCRIPTION = 'What Craft Football keeps about you, how visits are counted, and how to opt out.'

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: '/privacy' },
}

const TEXT = 'font-inter-body text-base leading-[1.65] text-[#a9bfd9]'
const LINK = 'text-[#38bdf8] hover:text-[#7dd3fc]'

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[23px] font-bold leading-[1.15] tracking-[-.025em] text-[#f4f9ff] sm:text-[27px]">{title}</h2>
      {children}
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <>
      <main className={cn(CONTAINER, 'pb-16 pt-10 sm:pt-[76px]')}>
        <div className="mx-auto max-w-2xl">
          <Label className="text-[#bef264]">Last updated 2 January 2027</Label>
          <h1 className="mt-4 text-[42px] font-bold leading-[.98] tracking-[-.035em] text-[#f4f9ff] sm:text-[60px]">Privacy</h1>
          <p className="mt-5 text-pretty font-inter-body text-lg leading-[1.6] text-[#cfe0f4]">
            What Craft Football keeps about you, who helps store it, and how to stop your visits being counted.
          </p>

          <div className="mt-11 flex flex-col gap-11">
            <Block title="Your account and league">
              <p className={TEXT}>
                If you create an account, we keep your name and email address, so you can sign in and your league knows
                who you are. We email you sign-in codes, and league admins get an email when someone asks to join.
              </p>
              <p className={TEXT}>
                Leagues keep what their organisers and players add: player names, teams, results, notes and who has
                paid. League pages, with player names, results and stats, can be seen by anyone who has the link. We
                ask search engines not to list them.
              </p>
              <p className={TEXT}>
                The Craft Football team can view leagues, including what their admins see, to fix problems and improve
                the service. We keep a record each time we open a league this way.
              </p>
              <p className={TEXT}>
                You can delete your account in <Link href="/settings" className={LINK}>your settings</Link>. Your name
                stays in your league&apos;s past results. Ask the league&apos;s organiser if you want it changed.
              </p>
            </Block>

            <Block title="How visits are counted">
              <p className={TEXT}>
                We count which pages are opened and a few actions, such as creating a league or sharing a result, to see
                what works and what to fix. We also see your type of device and browser, its language and time zone, and the site you came from. We
                do not record your screen, and player names and email addresses are never sent with these counts.
              </p>
              <p className={TEXT}>
                Counting uses no cookies. To avoid counting one person twice in a day, your internet address and
                browser type are turned into a code that changes daily and cannot be turned back. It is not used to
                follow you from one day to the next, or to any other site.
              </p>
              <p className={TEXT}>
                Two companies do the counting for us: PostHog, which keeps the counts in Germany, and Vercel. The
                switch below turns both off in this browser. It saves your choice on this device, and you will need to
                set it again on any other.
              </p>
              <UsageOptOut />
            </Block>

            <Block title="The iPhone app">
              <p className={TEXT}>
                The app uses the same account and leagues as the site. It keeps you signed in using your iPhone&apos;s
                secure storage, and keeps a copy of the pages you have opened on the phone so they load quickly. Signing
                out removes that copy. The app does not count your visits or track you.
              </p>
              <p className={TEXT}>
                If you sign in with Apple or Google, they tell us your name and email address. With Apple you can hide
                your email, and we are then given a private forwarding address instead.
              </p>
              <p className={TEXT}>
                If you turn on Face ID or fingerprint log in, your phone makes a key and we keep the half that lets us
                recognise it. Your face and fingerprint never leave your phone. Remove it any time in Your details.
              </p>
            </Block>

            <Block title="Cookies">
              <p className={TEXT}>
                We only use cookies the site needs: to keep you signed in, to show the right layout for your screen and
                to remember where you are while you set up a league. None are used for advertising.
              </p>
            </Block>

            <Block title="Who helps run the site">
              <p className={TEXT}>
                Supabase stores accounts and leagues, in Ireland. Vercel hosts the site. Resend sends our emails to
                league admins, and passes on messages from the form below to our inbox at Google.
                They handle this information only to provide those services to us. We do not sell your information or
                share it with advertisers.
              </p>
            </Block>

            <Block title="Your rights">
              <p className={TEXT}>
                Under UK law you can ask for a copy of what we hold about you, or ask us to correct or delete it. Use
                the form below. If you are unhappy with how we handle it, you can complain to the{' '}
                <a href="https://ico.org.uk/make-a-complaint/" className={LINK}>Information Commissioner&apos;s Office</a>.
              </p>
            </Block>

            <Block title="Contact us">
              <p className={TEXT}>
                Ask about your information, or anything else about the site. We only use your email address to reply.
              </p>
              <ContactForm />
            </Block>
          </div>
        </div>
      </main>
      <LandingFooter />
    </>
  )
}
