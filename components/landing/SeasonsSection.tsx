'use client'

import { useState } from 'react'
import { SEASONS } from '@/components/landing/demo-data'
import { BodyText, CARD, FeatureSection, Label, TrophyBadge } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

const YEAR = SEASONS.length - 1
const RECORDS = [
  { label: 'Longest winning streak', name: 'Sofia Marsh', value: '7' },
  { label: 'Best duo', name: 'Marcus & Rav', value: '75%' },
  { label: 'Most games in a row', name: 'Rav Singh', value: '31' },
]
const HEAD = 'w-[9%] border-t border-[#17263c] py-2.5 font-plex text-[11px] font-semibold text-[#8ba4c4]'
const CELL = 'border-t border-[#17263c] py-3'

export function SeasonsSection() {
  const [selected, setSelected] = useState(YEAR)
  const { label, rows } = SEASONS[selected]

  return (
    <FeatureSection
      id="seasons"
      flip
      label="Across the year"
      labelClass="text-[#bef264]"
      title="A champion every quarter, and every year."
      copy={
        <>
          <BodyText>
            Every quarter starts a fresh table, so a bad spring is soon forgotten. Add the quarters up and you get a
            Champion of the Year.
          </BodyText>
          <BodyText>
            Behind it sits the record book: longest streaks, best duos, biggest rivalry and the trophy cabinet.
          </BodyText>
        </>
      }
    >
      <div className={CARD}>
        <div className="flex border-b border-[#1b2c46] bg-[#0c1728]">
          {SEASONS.map((season, i) => (
            <button
              key={season.label}
              type="button"
              aria-pressed={i === selected}
              onClick={() => setSelected(i)}
              className={cn(
                'min-h-[58px] min-w-0 flex-1 cursor-pointer border-b-2 border-transparent px-0.5 py-2 text-sm font-bold text-[#8ba4c4] transition-colors hover:text-[#f4f9ff]',
                i === selected && 'border-[#bef264] text-[#f4f9ff]'
              )}
            >
              {season.label}
              <span className="mt-0.5 block font-inter-body text-[11px] font-normal text-[#8ba4c4]">
                {season.rows[0].name.split(' ')[0]}
              </span>
            </button>
          ))}
        </div>
        <div className="flex items-center justify-between gap-4 p-5">
          <div>
            <Label className="text-[#bef264]">{selected === YEAR ? 'Champion of the Year' : `${label} 2025 champion`}</Label>
            <p className="mt-2 text-[26px] font-bold leading-[1.05] tracking-[-.03em] text-[#f4f9ff] sm:text-[32px]">{rows[0].name}</p>
          </div>
          <TrophyBadge />
        </div>
        <table className="w-full table-fixed border-separate border-spacing-0 text-center">
          <thead>
            <tr>
              <th scope="col" className={cn(HEAD, 'w-[10%]')}>#</th>
              <th scope="col" className={cn(HEAD, 'w-[34%] text-left')}>Player</th>
              <th scope="col" className={HEAD}>P</th>
              <th scope="col" className={HEAD}>W</th>
              <th scope="col" className={HEAD}>D</th>
              <th scope="col" className={HEAD}>L</th>
              <th scope="col" className={cn(HEAD, 'w-[10%]')}>GD</th>
              <th scope="col" className={cn(HEAD, 'w-[10%]')}>Pts</th>
            </tr>
          </thead>
          <tbody className="font-plex text-[13px] text-[#cfe0f4]">
            {rows.map((r, i) => (
              <tr key={r.name}>
                <td className={CELL}>{i + 1}</td>
                <th scope="row" className={cn(CELL, 'text-left font-inter-body text-sm font-semibold text-[#f4f9ff]')}>{r.name}</th>
                <td className={CELL}>{r.won + r.drawn + r.lost}</td>
                <td className={CELL}>{r.won}</td>
                <td className={CELL}>{r.drawn}</td>
                <td className={CELL}>{r.lost}</td>
                <td className={CELL}>{r.goalDifference > 0 ? `+${r.goalDifference}` : r.goalDifference}</td>
                <td className={cn(CELL, 'font-bold text-[#38bdf8]')}>{r.won * 3 + r.drawn}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className={cn(CARD, 'mt-3.5 divide-y divide-[#17263c] px-5 py-1')}>
        {RECORDS.map((record) => (
          <div key={record.label} className="flex items-center justify-between gap-4 py-[13px]">
            <div>
              <Label className="tracking-[.06em]">{record.label}</Label>
              <p className="mt-1 text-base font-bold text-[#f4f9ff]">{record.name}</p>
            </div>
            <span className="font-plex text-xl font-bold text-[#38bdf8]">{record.value}</span>
          </div>
        ))}
      </div>
    </FeatureSection>
  )
}
