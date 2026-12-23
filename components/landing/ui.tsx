import { Trophy } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Page-width container shared by every landing section. */
export const CONTAINER = 'mx-auto max-w-[1200px] px-5 sm:px-11'
export const CARD =
  'overflow-hidden rounded-xl border border-[#1b2c46] bg-[#0a1421] shadow-[0_18px_44px_rgba(0,0,0,.42)]'
export const PRIMARY_CTA =
  'inline-flex items-center justify-center whitespace-nowrap rounded bg-[#38bdf8] font-bold text-[#05101d] transition-colors hover:bg-[#7dd3fc]'
export const GHOST_CTA =
  'inline-flex items-center justify-center whitespace-nowrap rounded border border-[#223a5c] font-semibold text-[#cfe0f4] transition-colors hover:border-[#38bdf8] hover:text-white'

interface TextProps {
  className?: string
  children: React.ReactNode
}

export function Label({ className, children }: TextProps) {
  return (
    <p className={cn('font-plex text-[11px] font-semibold uppercase leading-normal tracking-[.14em] text-[#8ba4c4]', className)}>
      {children}
    </p>
  )
}

export function SectionHeading({ className, children }: TextProps) {
  return (
    <h2 className={cn('text-balance text-[34px] font-bold leading-[1.02] tracking-[-.035em] text-[#f4f9ff] sm:text-[42px] min-[75rem]:text-[50px]', className)}>
      {children}
    </h2>
  )
}

export function BodyText({ className, children }: TextProps) {
  return (
    <p className={cn('mt-4 max-w-[520px] text-pretty font-inter-body text-base leading-[1.65] text-[#8ba4c4]', className)}>
      {children}
    </p>
  )
}

export function TrophyBadge({ className }: { className?: string }) {
  return (
    <span className={cn('inline-flex size-[58px] shrink-0 items-center justify-center rounded-full border border-[#bef264]/40 bg-[#bef264]/12 text-[#bef264]', className)}>
      <Trophy aria-hidden="true" strokeWidth={1.8} className="size-[45%]" />
    </span>
  )
}

const FORM_COLOURS = {
  A: { W: 'bg-[#38bdf8]', D: 'bg-[#3d5578]', L: 'bg-[#e2686f]' },
  B: { W: 'bg-[#a78bfa]', D: 'bg-[#4b4275]', L: 'bg-[#e2686f]' },
}

/** A last-five run, such as WWDWL, as coloured bars. */
export function FormBars({ form, side = 'A' }: { form: string; side?: 'A' | 'B' }) {
  return (
    <span role="img" aria-label={`Last five: ${form.split('').join(' ')}`} className="flex shrink-0 gap-[3px]">
      {form.split('').map((result, i) => (
        <span key={i} className={cn('h-1.5 w-[11px] rounded-[2px]', FORM_COLOURS[side][result as 'W' | 'D' | 'L'])} />
      ))}
    </span>
  )
}

interface FeatureSectionProps {
  id: string
  label: string
  labelClass: string
  title: string
  copy: React.ReactNode
  /** Puts the demo on the left on desktop. The copy always leads on phones. */
  flip?: boolean
  /** Raised background with hairlines, to separate it from its neighbours. */
  band?: boolean
  children: React.ReactNode
}

/** Copy on one side, a product demo on the other. */
export function FeatureSection({ id, label, labelClass, title, copy, flip, band, children }: FeatureSectionProps) {
  return (
    <section id={id} className={cn('scroll-mt-[110px]', band && 'border-y border-[#17263c] bg-[#0a1421]')}>
      <div className={cn(CONTAINER, 'grid items-center gap-10 py-12 sm:py-16 lg:gap-16 lg:py-24', flip ? 'lg:grid-cols-[1.2fr_.8fr]' : 'lg:grid-cols-[.8fr_1.2fr]')}>
        <div className={cn('min-w-0', flip && 'lg:order-2')}>
          <Label className={labelClass}>{label}</Label>
          <SectionHeading className="mt-3.5">{title}</SectionHeading>
          {copy}
        </div>
        <div className="min-w-0">{children}</div>
      </div>
    </section>
  )
}
