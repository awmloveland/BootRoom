import Link from 'next/link'
import { cn } from '@/lib/utils'
import { TeamSheet } from '@/components/landing/TeamSheet'
import { BodyText, CARD, CONTAINER, GHOST_CTA, Label, PRIMARY_CTA, TrophyBadge } from '@/components/landing/ui'

/** Rounded down from the database on 23 Dec 2026, test leagues left out. Fixed on purpose: no live query. */
const HERO_STATS = [
  { value: '80+', label: 'Players' },
  { value: '850+', label: 'Appearances' },
  { value: '2025', label: 'Scoring since' },
]

export function Hero() {
  return (
    <section className="relative overflow-hidden bg-[radial-gradient(#16283f_1.4px,transparent_1.4px)] bg-[length:24px_24px]">
      <div className={cn(CONTAINER, 'grid items-center gap-12 pb-14 pt-10 sm:pt-14 lg:grid-cols-2 lg:pb-[84px] lg:pt-[72px]')}>
        <div className="min-w-0">
          <Label className="text-[#bef264]">Free while in beta · 5, 6 &amp; 7-a-side</Label>
          <h1 className="mt-[18px] text-balance text-[40px] font-bold leading-[.95] tracking-[-.035em] text-[#f4f9ff] sm:text-[60px] min-[75rem]:text-[80px]">
            Results, stats and fair teams.
          </h1>
          <p className="mt-3.5 text-2xl font-bold leading-[1.05] tracking-[-.03em] text-[#38bdf8] sm:text-[30px] min-[75rem]:text-[34px]">
            For your weekly game.
          </p>
          <BodyText className="mt-[22px]">
            You run the game. Craft Football picks even sides, keeps every result, builds the tables and
            remembers who still owes you for the pitch.
          </BodyText>
          <div className="mt-7 flex max-w-[400px] flex-wrap gap-2.5">
            <Link href="/new" className={cn(PRIMARY_CTA, 'h-[52px] flex-auto px-[26px] text-[15px]')}>
              Start your league
            </Link>
            <a href="#features" className={cn(GHOST_CTA, 'h-[52px] flex-auto px-[22px] text-[15px]')}>
              What it does
            </a>
          </div>
          <div className="mt-10 flex flex-wrap gap-x-9 gap-y-5 border-t border-[#17263c] pt-6">
            {HERO_STATS.map((stat) => (
              <div key={stat.label}>
                <p className="font-plex text-[26px] font-bold leading-none tracking-[-.03em] text-[#f4f9ff] sm:text-[34px]">
                  {stat.value}
                </p>
                <Label className="mt-2 tracking-[.1em]">{stat.label}</Label>
              </div>
            ))}
          </div>
        </div>

        {/* The two floating cards overlap the match card and stick out past opposite corners */}
        <div className="min-w-0">
          <div className="relative z-[1] -mb-[30px] -ml-2 flex w-[min(330px,88%)] items-center justify-between gap-3.5 rounded-[10px] border border-[#bef264]/40 bg-[#14241f] px-[18px] py-[15px] shadow-[0_22px_50px_rgba(0,0,0,.6)] sm:-ml-6 min-[75rem]:-ml-8">
            <div>
              <Label className="text-[#bef264]">Q4 2025 champion</Label>
              <p className="mt-1.5 text-[22px] font-bold leading-[1.1] tracking-[-.03em] text-[#f4f9ff]">Marcus Reid</p>
              <p className="mt-[5px] font-inter-body text-[13px] text-[#a9bfd9]">25 pts · 8 wins · 1 draw</p>
            </div>
            <TrophyBadge className="size-[46px]" />
          </div>
          <div className={CARD}>
            <div className="flex flex-wrap justify-between gap-x-3 gap-y-1 border-b border-[#1b2c46] bg-[#0c1728] px-5 pb-[13px] pt-11">
              <Label>Week 14 · 25 Mar · 5-a-side</Label>
              <Label className="text-[#bef264]">Full time</Label>
            </div>
            <div className="px-5 pb-5 pt-6 text-center">
              <p className="font-plex text-[44px] font-bold leading-[.9] tracking-[-.04em] text-[#38bdf8] sm:text-[58px]">+2</p>
              <Label className="mt-3">Team A won by 2 goals</Label>
            </div>
            <div className="px-5 pb-[74px]">
              <TeamSheet
                a={{ rating: '40.912', players: ['Marcus Reid', 'Callum Shaw', 'Rav Singh'] }}
                b={{ rating: '40.888', players: ['Jordan Taylor', 'Dylan Carter', 'Nathan Wright'] }}
              />
            </div>
          </div>
          <div className="relative -mr-2 -mt-[52px] ml-auto w-[min(360px,92%)] rounded-[10px] border border-[#2c4a72] bg-[#101d31] px-[18px] py-4 shadow-[0_22px_50px_rgba(0,0,0,.6)] sm:-mr-6 min-[75rem]:-mr-8">
            <div className="flex items-end justify-between gap-3.5">
              <div>
                <Label>Pitch fees · last 30 days</Label>
                <p className="mt-2 text-[30px] font-bold leading-none tracking-[-.03em] text-[#f4f9ff]">£42 to collect</p>
              </div>
              <span className="whitespace-nowrap font-plex text-xs font-semibold text-[#bef264]">£198 in</span>
            </div>
            <div className="mt-3.5 h-1.5 overflow-hidden rounded-[3px] bg-[#1b2c46]">
              <div className="h-full w-[82.5%] bg-[#bef264]" />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
