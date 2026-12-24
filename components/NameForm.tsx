'use client'

import { useState } from 'react'

const FIELD = 'w-full rounded-xl border border-[#1b2c46] bg-[#0a1421] px-4 py-2 text-[#f4f9ff] placeholder:text-[#4f688a] focus:border-[#38bdf8] focus:outline-none'

export function NameForm({ redirect }: { redirect: string }) {
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const res = await fetch('/api/auth/profile', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ first_name: first.trim(), last_name: last.trim() }),
    }).catch(() => null)
    if (res?.ok) {
      window.location.href = redirect
      return
    }
    setError('Could not save your name. Try again.')
    setBusy(false)
  }

  return (
    <main className="mx-auto max-w-sm px-4 py-16">
      <h1 className="mb-2 text-xl font-semibold text-[#f4f9ff]">What is your name?</h1>
      <p className="mb-6 text-sm text-[#8ba4c4]">Use the name your teammates know you by.</p>
      <form onSubmit={save} className="space-y-3">
        <input aria-label="First name" placeholder="First name" autoComplete="given-name" maxLength={40} required value={first} onChange={(e) => setFirst(e.target.value)} className={FIELD} />
        <input aria-label="Last name" placeholder="Last name" autoComplete="family-name" maxLength={40} required value={last} onChange={(e) => setLast(e.target.value)} className={FIELD} />
        {error && <p role="alert" className="text-sm text-[#e2686f]">{error}</p>}
        <button type="submit" disabled={busy || !first.trim() || !last.trim()} className="w-full rounded bg-[#38bdf8] px-4 py-2 font-bold text-[#05101d] transition-colors hover:bg-[#7dd3fc] disabled:opacity-50">
          {busy ? 'Saving…' : 'Continue'}
        </button>
      </form>
    </main>
  )
}
