'use client'

import { useState } from 'react'
import { TeamSheet, type DemoTeam } from '@/components/landing/TeamSheet'
import { BodyText, CARD, FeatureSection, GHOST_CTA, Label } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const SPLITS: { a: DemoTeam; b: DemoTeam }[] = [
  {
    a: { rating: '40.912', players: ['Marcus Reid', 'Callum Shaw', 'Rav Singh', 'Sofia Marsh', 'Sam Okafor'] },
    b: { rating: '40.888', players: ['Jordan Taylor', 'Dylan Carter', 'Nathan Wright', 'Priya Nair', 'Leon Brooks'] },
  },
  {
    a: { rating: '40.941', players: ['Jordan Taylor', 'Sofia Marsh', 'Sam Okafor', 'Dylan Carter', 'Leon Brooks'] },
    b: { rating: '40.966', players: ['Marcus Reid', 'Callum Shaw', 'Rav Singh', 'Priya Nair', 'Nathan Wright'] },
  },
  {
    a: { rating: '41.106', players: ['Marcus Reid', 'Nathan Wright', 'Sofia Marsh', 'Priya Nair', 'Leon Brooks'] },
    b: { rating: '40.794', players: ['Jordan Taylor', 'Callum Shaw', 'Rav Singh', 'Sam Okafor', 'Dylan Carter'] },
  },
]

export function TeamsSection() {
  const [index, setIndex] = useState(0)
  const split = SPLITS[index]

  return (
    <FeatureSection
      id="teams"
      flip
      label="Before kick-off"
      labelClass="text-[#c4b5fd]"
      title="Fair teams, picked by the numbers."
      copy={
        <>
          <BodyText>
            Tap in who is playing. The team builder weighs every player&apos;s results, who can keep goal and how
            recently they have played, then offers up to five even splits.
          </BodyText>
          <BodyText>
            Not happy? Swap two players and watch the odds move. Guests and new faces are no problem.
          </BodyText>
        </>
      }
    >
      <div className={cn(CARD, 'bg-[#060b14]')}>
        <div className="flex flex-wrap justify-between gap-x-3 gap-y-1.5 border-b border-[#1b2c46] bg-[#0c1728] px-5 py-3.5">
          <Label>Tonight&apos;s teams · 5-a-side</Label>
          <Label className="text-[#bef264]">Even on paper</Label>
        </div>
        <div className="p-5">
          <TeamSheet a={split.a} b={split.b} />
          <div className="mt-5 flex items-center gap-3 border-t border-[#1b2c46] pt-4 font-plex text-[15px] font-bold">
            <span className="text-[#7dd3fc]">50%</span>
            <span className="flex h-1.5 flex-1 overflow-hidden rounded-[3px] bg-[#a78bfa]">
              <span className="w-1/2 bg-[#38bdf8]" />
            </span>
            <span className="text-[#c4b5fd]">50%</span>
          </div>
          <Label className="mt-2.5 text-center normal-case tracking-[.06em]">
            Too close to call, this one could go either way
          </Label>
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              onClick={() => setIndex((index + 1) % SPLITS.length)}
              className={cn(GHOST_CTA, 'h-11 cursor-pointer px-[18px] text-[13px] font-bold')}
            >
              Shuffle teams ({index + 1}/{SPLITS.length})
            </button>
          </div>
        </div>
      </div>
    </FeatureSection>
  )
}
