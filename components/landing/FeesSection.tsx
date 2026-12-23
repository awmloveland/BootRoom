'use client'

import { useState } from 'react'
import { BodyText, CARD, FeatureSection, GHOST_CTA, Label, PRIMARY_CTA } from '@/components/landing/ui'
import { cn } from '@/lib/utils'

/** Four 10-player games at £6 each. */
const TOTAL = 240
const DEBTS = [
  { name: 'Dylan Carter', note: '4, 11 and 18 Mar', dates: '4 Mar, 11 Mar, 18 Mar', amount: 18 },
  { name: 'Leon Brooks', note: '25 Mar, plus a guest', dates: '25 Mar, 25 Mar (+1)', amount: 12 },
  { name: 'Harry Patel', note: '25 Mar', dates: '25 Mar', amount: 6 },
  { name: 'Priya Nair', note: '18 Mar', dates: '18 Mar', amount: 6 },
]

export function FeesSection() {
  const [paid, setPaid] = useState<string[]>([])
  const [showMessage, setShowMessage] = useState(false)

  const due = DEBTS.filter((debt) => !paid.includes(debt.name))
  const owed = due.reduce((sum, debt) => sum + debt.amount, 0)
  const collected = TOTAL - owed
  const message = [
    'Wednesday Football · Money owed',
    ...(due.length ? due.map((debt) => `${debt.name} · £${debt.amount}\n${debt.dates}`) : ['All square, nobody owes anything.']),
    `Total outstanding · £${owed}\n£6 per player per game`,
  ].join('\n\n')

  function togglePaid(name: string) {
    setPaid((current) => (current.includes(name) ? current.filter((n) => n !== name) : [...current, name]))
  }

  return (
    <FeatureSection
      id="fees"
      flip
      label="Settling up"
      labelClass="text-[#bef264]"
      title="Know who still owes you."
      copy={
        <>
          <BodyText>
            Set what a game costs. Craft Football works out who owes what from who played, and a guest goes on the tab
            of whoever brought them.
          </BodyText>
          <BodyText>
            Tick people off as they pay, then send the list to the group chat. Only league admins can see it.
          </BodyText>
          <BodyText className="mt-5 border-t border-[#17263c] pt-4 text-sm leading-[1.6]">
            Craft Football keeps track of payments. It does not take them, so people pay you the way they do now.
          </BodyText>
        </>
      }
    >
      <div className={CARD}>
        <div className="p-5">
          <div className="flex flex-wrap items-start justify-between gap-3.5">
            <div>
              <Label>Outstanding · last 30 days</Label>
              <p className={cn('mt-2.5 text-[44px] font-bold leading-none tracking-[-.04em]', owed ? 'text-[#e2686f]' : 'text-[#bef264]')}>
                £{owed}
              </p>
              <Label className="mt-2 normal-case tracking-[.06em]">
                {owed ? `Owed by ${due.length} ${due.length === 1 ? 'player' : 'players'}` : 'Everyone is square'}
              </Label>
            </div>
            <button
              type="button"
              onClick={() => setShowMessage(!showMessage)}
              className={cn(PRIMARY_CTA, 'h-11 cursor-pointer px-[18px] text-[13px]')}
            >
              {showMessage ? 'Back to the list' : 'Share breakdown'}
            </button>
          </div>
          <div className="mt-[18px] flex flex-wrap gap-x-8 gap-y-3 border-t border-[#17263c] pt-4 text-lg font-bold text-[#f4f9ff]">
            <div><Label className="mb-1.5">Games</Label>4</div>
            <div>
              <Label className="mb-1.5">Collected</Label>
              <span className="text-[#bef264]">£{collected}</span>{' '}
              <span className="text-xs font-medium text-[#8ba4c4]">of £{TOTAL}</span>
            </div>
            <div><Label className="mb-1.5">Per player</Label>£6</div>
          </div>
          <div className="mt-4 h-1.5 overflow-hidden rounded-[3px] bg-[#17263c]">
            <div className="h-full bg-[#bef264] transition-[width] motion-reduce:transition-none" style={{ width: `${(collected / TOTAL) * 100}%` }} />
          </div>
        </div>
        {showMessage ? (
          <div className="border-t border-[#1b2c46] p-5">
            <Label>Ready for the group chat</Label>
            <p className="mt-3 whitespace-pre-line rounded-lg bg-[#12304a] p-4 font-inter-body text-sm leading-[1.55] text-[#eaf2ff]">
              {message}
            </p>
          </div>
        ) : (
          <ul className="divide-y divide-[#17263c] border-t border-[#1b2c46]">
            {DEBTS.map((debt) => {
              const isPaid = paid.includes(debt.name)
              return (
                <li key={debt.name} className="flex items-center gap-3.5 px-5 py-[11px]">
                  <div className="min-w-0 flex-1 font-inter-body">
                    <p className="text-[15px] font-bold text-[#f4f9ff]">{debt.name}</p>
                    <p className="mt-[3px] text-[13px] text-[#8ba4c4]">{debt.note}</p>
                  </div>
                  <span className={cn('font-plex text-base font-bold', isPaid ? 'text-[#bef264]' : 'text-[#e2686f]')}>£{debt.amount}</span>
                  <button
                    type="button"
                    onClick={() => togglePaid(debt.name)}
                    aria-label={`${isPaid ? 'Mark unpaid' : 'Mark paid'}: ${debt.name}`}
                    className={cn(GHOST_CTA, 'h-11 w-[104px] cursor-pointer text-[13px] font-bold', isPaid && 'border-[#bef264]/40 text-[#bef264]')}
                  >
                    {isPaid ? 'Paid' : 'Mark paid'}
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </div>
    </FeatureSection>
  )
}
