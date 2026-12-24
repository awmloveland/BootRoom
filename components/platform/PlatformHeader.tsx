// components/platform/PlatformHeader.tsx
// Title and tabs at the top of the two platform dashboard pages.
import Link from 'next/link'
import { ChartColumn, LayoutGrid } from 'lucide-react'
import { LeaveOutThisBrowser } from '@/components/UsageOptOut'
import { cn } from '@/lib/utils'

const TABS = [
  { key: 'overview', label: 'Overview', href: '/platform', icon: LayoutGrid },
  { key: 'usage', label: 'Usage', href: '/platform/usage', icon: ChartColumn },
] as const

export function PlatformHeader({ active }: { active: (typeof TABS)[number]['key'] }) {
  return (
    <>
      <p className="font-plex text-[9px] font-bold uppercase tracking-[.2em] text-[#bef264]">Developers only</p>
      <h1 className="mt-2 text-[26px] font-bold leading-none tracking-[-.035em] text-[#f4f9ff] sm:text-[30px]">Platform</h1>
      <nav aria-label="Platform" className="mt-5 flex gap-1 border-b border-[#17263c]">
        {TABS.map(({ key, label, href, icon: Icon }) => (
          <Link
            key={key}
            href={href}
            aria-current={active === key ? 'page' : undefined}
            className={cn(
              '-mb-px flex items-center gap-2 border-b-2 px-3 pb-[11px] pt-2 font-plex text-[10.5px] font-bold uppercase tracking-[.14em] transition-colors',
              active === key ? 'border-[#38bdf8] text-[#f4f9ff]' : 'border-transparent text-[#8ba4c4] hover:text-[#f4f9ff]'
            )}
          >
            <Icon className="size-[13px]" />
            {label}
          </Link>
        ))}
      </nav>
      <LeaveOutThisBrowser />
    </>
  )
}
