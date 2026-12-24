// components/platform/UsagePeriod.tsx
// Switches every usage chart between the last 30 and the last 7 days.
'use client'

import { useState } from 'react'
import { pillClassName } from '@/components/YearTabs'

const PERIODS = [['month', '30 days'], ['week', '7 days']] as const

export function UsagePeriod({ week, month }: { week: React.ReactNode; month: React.ReactNode }) {
  const [period, setPeriod] = useState<'week' | 'month'>('month')
  return (
    <>
      <div role="group" aria-label="Period" className="mb-2.5 flex gap-2">
        {PERIODS.map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={period === value}
            onClick={() => setPeriod(value)}
            className={pillClassName(period === value)}
          >
            {label}
          </button>
        ))}
      </div>
      {period === 'week' ? week : month}
    </>
  )
}
