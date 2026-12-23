'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { CARD, GHOST_CTA } from '@/components/landing/ui'

/** A ready-written group chat message with a copy button. */
export function CopyMessage({ title, text }: { title: string; text: string }) {
  const [copied, setCopied] = useState(false)

  async function copy() {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Clipboard unavailable: the message is on the page to select by hand.
    }
  }

  return (
    <div className={cn(CARD, 'shadow-none')}>
      <div className="flex items-center justify-between gap-3 border-b border-[#1b2c46] bg-[#0c1728] px-[18px] py-[11px]">
        <h3 className="text-[15px] font-bold text-[#f4f9ff]">{title}</h3>
        <button type="button" onClick={copy} aria-label={`Copy message: ${title}`} className={cn(GHOST_CTA, 'h-11 w-[84px] cursor-pointer text-[13px] font-bold')}>
          <span aria-live="polite">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>
      <p className="p-[18px] font-inter-body text-base leading-[1.6] text-[#eaf2ff]">{text}</p>
    </div>
  )
}
