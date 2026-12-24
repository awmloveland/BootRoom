'use client'

import { useState } from 'react'
import { PRIMARY_CTA } from '@/components/landing/ui'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { MAX_CONTACT_MESSAGE } from '@/lib/contact'
import { cn } from '@/lib/utils'

const LABEL = 'mb-2 block font-inter-body text-sm font-semibold text-[#cfe0f4]'
// 16px text, because iPhones zoom the page in on anything smaller.
const FIELD = 'bg-[#0c1728] font-inter-body text-base text-[#f4f9ff]'

/** Sends a message to the people who run the site, without showing their address. */
export function ContactForm() {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>('idle')
  const [error, setError] = useState<string | null>(null)

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const { email, message, website } = Object.fromEntries(new FormData(e.currentTarget))
    setState('sending')
    setError(null)
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, message, website }),
      })
      if (res.ok) return setState('sent')
      if (res.status === 429) setError('That is a lot of messages. Try again in a few minutes.')
      else setError((await res.json().catch(() => null))?.error ?? 'Your message was not sent. Try again in a few minutes.')
    } catch {
      setError('Your message was not sent. Check your connection and try again.')
    }
    setState('idle')
  }

  if (state === 'sent') {
    return (
      <p role="status" className="rounded-xl border border-[#1b2c46] bg-[#0a1421] p-5 font-inter-body text-base leading-[1.65] text-[#f4f9ff]">
        Message sent. We will reply to the email address you gave.
      </p>
    )
  }

  return (
    <form onSubmit={submit} className="relative rounded-xl border border-[#1b2c46] bg-[#0a1421] p-5">
      <Label htmlFor="contact-email" className={LABEL}>Your email address</Label>
      <Input id="contact-email" name="email" type="email" autoComplete="email" required maxLength={254} className={cn(FIELD, 'h-11')} />
      <Label htmlFor="contact-message" className={cn(LABEL, 'mt-5')}>Your message</Label>
      <textarea
        id="contact-message"
        name="message"
        required
        rows={5}
        maxLength={MAX_CONTACT_MESSAGE}
        className={cn(FIELD, 'block w-full rounded border border-[#1b2c46] px-3 py-2.5 leading-normal focus:border-[#38bdf8] focus:outline-none focus:ring-0')}
      />
      {/* Hidden from people and screen readers; bots fill in everything. */}
      <div aria-hidden="true" className="absolute -left-[9999px]">
        <label htmlFor="contact-website">Website</label>
        <input id="contact-website" name="website" tabIndex={-1} autoComplete="off" />
      </div>
      {error && <p role="alert" className="mt-3 font-inter-body text-[13px] text-[#e2686f]">{error}</p>}
      <button type="submit" disabled={state === 'sending'} className={cn(PRIMARY_CTA, 'mt-4 h-11 px-6 text-sm disabled:opacity-60')}>
        {state === 'sending' ? 'Sending…' : 'Send message'}
      </button>
    </form>
  )
}
