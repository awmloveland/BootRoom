import type { Metadata, Viewport } from 'next'
import { IBM_Plex_Mono, Inter, Space_Grotesk } from 'next/font/google'
import { Suspense } from 'react'
import { Navbar } from '@/components/ui/navbar'
import { NavbarSession } from '@/components/NavbarSession'
import { ViewportCookie } from '@/components/ViewportCookie'
import { SessionKeepAlive } from '@/components/SessionKeepAlive'
import { UsagePageViews } from '@/components/UsagePageViews'
import { VisitorCounts } from '@/components/VisitorCounts'
import { SITE_TAGLINE } from '@/lib/utils'
import './globals.css'

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' })
const spaceGrotesk = Space_Grotesk({ subsets: ['latin'], variable: '--font-space-grotesk' })
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-mono',
})

export const metadata: Metadata = {
  metadataBase: new URL('https://craft-football.com'),
  // Pages set their own tab title; league pages override it in full (lib/metadata.ts).
  title: { default: 'Craft Football', template: '%s · Craft Football' },
  description: SITE_TAGLINE,
  // The default preview for every page without its own. Child metadata that
  // sets openGraph replaces this object, so share previews set their own image.
  // No url: pages inherit this object, and would all claim to be the home page.
  openGraph: {
    title: 'Craft Football',
    description: SITE_TAGLINE,
    siteName: 'Craft Football',
    images: [{ url: '/api/og/default', width: 1200, height: 630, alt: 'Craft Football' }],
  },
  twitter: { card: 'summary_large_image', images: ['/api/og/default'] },
  // Proves ownership to Google Search Console, which rechecks it: keep it here.
  verification: { google: '5fS5UjeqWjZunQ7Cdn5Sb1SVeY-aPtuefOiJWxOl0ms' },
}

export const viewport: Viewport = {
  themeColor: '#060b14',
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark bg-[#060b14] scroll-smooth [scroll-padding-top:118px] ${spaceGrotesk.variable} ${plexMono.variable} ${inter.variable}`}
    >
      <body className="relative isolate font-grotesk bg-[#060b14] text-[#eaf2ff] antialiased min-h-screen">
        {/* Dot field — decorative, fades out down the page; sits behind all content */}
        <div
          aria-hidden
          className="absolute inset-x-0 top-0 -z-10 h-[520px] pointer-events-none bg-[radial-gradient(#16283f_1.4px,transparent_1.4px)] bg-[length:24px_24px] [mask-image:linear-gradient(180deg,#000_0%,rgba(0,0,0,.4)_55%,transparent_100%)]"
        />
        <ViewportCookie />
        <SessionKeepAlive />
        <Suspense fallback={<Navbar session={null} pending />}>
          <NavbarSession />
        </Suspense>
        {children}
        <VisitorCounts />
        <UsagePageViews />
      </body>
    </html>
  )
}
