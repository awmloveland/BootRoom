import Link from 'next/link'
import { cn } from '@/lib/utils'
import { LoginLink } from '@/components/landing/LoginLink'

const TICKER_ITEMS: { text: string; highlight?: boolean }[] = [
  { text: 'WK14 · TEAM A WON BY 2' },
  { text: 'M. REID IS THE 2025 CHAMPION', highlight: true },
  { text: 'WK13 · TEAM B WON BY 2' },
  { text: 'S. MARSH · 3 WINS ON THE SPIN', highlight: true },
  { text: 'WK12 · DRAWN' },
  { text: 'R. SINGH · 50TH CAP' },
]

const NAV_LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#setup', label: 'Get started' },
  { href: '/guides', label: 'Guides' },
  { href: '/#faq', label: 'FAQ' },
]

/** Scrolling strip of made-up results, home page only. */
function Ticker() {
  return (
    <div className="h-9 bg-[#0b1728] border-b border-[#17263c] flex items-center overflow-hidden">
      <span className="inline-flex items-center gap-[7px] flex-none px-[18px] h-full border-r border-[#17263c] font-plex text-[10px] font-bold tracking-[.18em] text-[#bef264]">
        <span className="w-1.5 h-1.5 rounded-full bg-[#bef264] animate-cf-pulse motion-reduce:animate-none" />
        LATEST
      </span>
      <div className="flex-1 overflow-hidden">
        <div className="flex w-max animate-cf-tick motion-reduce:animate-none font-plex text-[11px] tracking-[.1em] text-[#8ba4c4]">
          {/* Even number of copies keeps the -50% loop seamless; four keeps one half
              of the strip wider than the viewport on ultrawide screens. */}
          {[0, 1, 2, 3].map((copy) => (
            <span key={copy} aria-hidden={copy > 0} className="flex">
              {TICKER_ITEMS.map((item) => (
                <span key={item.text} className={item.highlight ? 'px-[26px] text-[#38bdf8]' : 'px-[26px]'}>
                  {item.text}
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}

/** The marketing header. `page` says where it is shown, to underline that page's link. */
export function LandingHeader({ page = 'home' }: { page?: 'home' | 'guides' }) {
  return (
    <header className="sticky top-0 z-50 bg-[rgba(6,11,20,.94)] backdrop-blur-[10px] border-b border-[#101d31]">
      {page === 'home' && <Ticker />}
      <div className="max-w-[1200px] mx-auto h-[74px] px-5 sm:px-11 flex items-center justify-between">
        <div className="flex h-full items-center gap-11">
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <img src="/logo.png" alt="" className="w-[34px] h-[34px] block shrink-0" />
            <span className="text-lg font-bold tracking-[-.02em] whitespace-nowrap">Craft Football</span>
          </Link>
          <nav aria-label="Main" className="hidden h-full gap-[30px] lg:flex">
            {NAV_LINKS.map((link) => {
              const current = link.href === `/${page}`
              return (
                // A plain anchor, so the home page's section links scroll without a route change
                <a
                  key={link.href}
                  href={link.href}
                  aria-current={current || undefined}
                  className={cn(
                    '-mb-px flex items-center border-b-[3px] border-transparent pt-[3px] text-base font-medium text-[#a9bfd9] transition-colors hover:text-[#f4f9ff]',
                    current && 'border-[#38bdf8] font-bold text-[#f4f9ff]',
                  )}
                >
                  {link.label}
                </a>
              )
            })}
          </nav>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/new"
            className="hidden sm:inline-flex items-center h-10 px-5 bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#05101d] rounded text-[13px] font-bold whitespace-nowrap transition-colors"
          >
            Start your league
          </Link>
          <LoginLink className="inline-flex items-center h-10 px-4 sm:px-[18px] border border-[#223a5c] hover:border-[#38bdf8] rounded text-[#cfe0f4] hover:text-white text-[13px] font-bold whitespace-nowrap transition-colors cursor-pointer">
            Log in
          </LoginLink>
        </div>
      </div>
    </header>
  )
}
