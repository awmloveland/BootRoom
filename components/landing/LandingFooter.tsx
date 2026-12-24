import Link from 'next/link'
import { cn } from '@/lib/utils'
import { LoginLink } from '@/components/landing/LoginLink'
import { CONTAINER } from '@/components/landing/ui'

const LINKS = [
  { href: '/#features', label: 'Features' },
  { href: '/#setup', label: 'Get started' },
  { href: '/guides', label: 'Guides' },
  { href: '/#faq', label: 'FAQ' },
  { href: '/privacy', label: 'Privacy' },
]

const linkClass = 'inline-flex h-11 cursor-pointer items-center hover:text-[#eaf2ff]'

export function LandingFooter() {
  return (
    <footer className={cn(CONTAINER, 'flex flex-wrap items-center justify-between gap-x-8 gap-y-4 py-9')}>
      <div className="flex items-center gap-[11px]">
        <img src="/logo.png" alt="" className="block size-7" />
        <span className="text-base font-bold tracking-[-.02em]">Craft Football</span>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-1 font-inter-body text-sm text-[#8ba4c4]">
        {LINKS.map((link) => (
          <Link key={link.href} href={link.href} className={linkClass}>{link.label}</Link>
        ))}
        <Link href="/team-picker" className={linkClass}>Free team picker</Link>
        <LoginLink className={linkClass}>Log in</LoginLink>
      </div>
    </footer>
  )
}
