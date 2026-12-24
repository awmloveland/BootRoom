'use client'

// The three auth forms, in their own module so the Supabase browser client
// they need is only downloaded when someone opens the sign-in dialog.
import { useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import { SocialSignIn } from '@/components/SocialSignIn'
import { resendCode, sendSignInCode, sendSignUpCode, verifyCode } from '@/lib/supabase/otp'
import { cn } from '@/lib/utils'

const inputClass =
  'w-full px-4 py-2 rounded-xl bg-[#0a1421] border border-[#1b2c46] text-[#f4f9ff] placeholder:text-[#4f688a] focus:outline-none focus:ring-0 focus:border-[#38bdf8]'

export function VerifyStep({
  email,
  onBack,
  onVerified,
  redirect,
}: {
  email: string
  onBack: () => void
  onVerified: () => void
  redirect: string
}) {
  const [code, setCode] = useState('')
  const [loading, setLoading] = useState(false)
  const [resending, setResending] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault()
    if (code.length !== 6) {
      setMessage({ type: 'error', text: 'Enter the 6-digit code from your email.' })
      return
    }
    setLoading(true)
    setMessage(null)
    const err = await verifyCode(email, code)
    if (err) {
      setMessage({ type: 'error', text: err })
      setLoading(false)
      return
    }
    // Leave the button on "Signing in…" and the dialog up until the browser
    // unloads the page, so nothing underneath changes while the next page loads.
    onVerified()
    const { pathname, search } = window.location
    window.location.href = redirect
    // Only the #fragment differs, so the browser stays on this page: reload it signed in.
    if (redirect.includes('#') && redirect.split('#')[0] === pathname + search) window.location.reload()
  }

  async function handleResend() {
    setResending(true)
    setMessage(null)
    const error = await resendCode(email)
    if (error) {
      setMessage({ type: 'error', text: error })
    } else {
      setMessage({ type: 'success', text: 'Code resent. Check your email.' })
    }
    setResending(false)
  }

  return (
    <form onSubmit={handleVerify} className="space-y-4 mt-4">
      <p className="text-sm text-[#8ba4c4]">
        No code after a minute? Check <span className="text-[#dff1ff]">{email}</span> is right, then resend.
      </p>
      <div>
        <label htmlFor="otp-code" className="block text-sm text-[#8ba4c4] mb-1">
          Code
        </label>
        <input
          id="otp-code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
          required
          className={cn(inputClass, 'tracking-[0.5em] text-center text-lg font-mono')}
          placeholder="------"
        />
      </div>
      {message && (
        <p className={cn('text-sm', message.type === 'success' ? 'text-[#38bdf8]' : 'text-[#e2686f]')}>
          {message.text}
        </p>
      )}
      <button
        type="submit"
        disabled={loading || code.length !== 6}
        className="w-full py-2 px-4 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#05101d] font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Signing in…' : 'Verify'}
      </button>
      {/* Back on the left where a back control is expected, the resend link on the right. */}
      <div className="flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={onBack}
          disabled={loading}
          className="inline-flex items-center gap-1.5 font-medium text-[#cfe0f4] transition-colors hover:text-white disabled:opacity-50"
        >
          <ArrowLeft className="size-4" aria-hidden />
          Back
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={resending || loading}
          className="font-medium text-[#38bdf8] transition-colors hover:text-[#7dd3fc] disabled:opacity-50"
        >
          {resending ? 'Sending…' : 'Resend code'}
        </button>
      </div>
    </form>
  )
}

export function SignInForm({
  onSent,
  onSwitchMode,
  signinOnly,
  redirect = '/',
}: {
  onSent: (email: string) => void
  onSwitchMode: () => void
  signinOnly?: boolean
  redirect?: string
}) {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const error = await sendSignInCode(email.trim().toLowerCase())
    if (error) {
      setError(error)
      setLoading(false)
      return
    }
    setLoading(false)
    onSent(email.trim().toLowerCase())
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
      <div>
        <label htmlFor="signin-email" className="block text-sm text-[#8ba4c4] mb-1">
          Email
        </label>
        <input
          id="signin-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={inputClass}
          placeholder="you@example.com"
        />
      </div>
      {error && <p className="text-sm text-[#e2686f]">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 px-4 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#05101d] font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Sending…' : 'Send code'}
      </button>
      <SocialSignIn redirect={redirect} />
      {signinOnly ? (
        <p className="text-xs text-[#6f88a8] text-center">
          Don&apos;t have an account? Ask your admin for an invite or hit &apos;Join League&apos; to request access.
        </p>
      ) : (
        <OrSwitchMode label="Create account" onClick={onSwitchMode} />
      )}
    </form>
  )
}

/** The "or" rule and secondary button that swaps between signing in and creating an account. */
function OrSwitchMode({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-[#1b2c46]" />
        <span className="text-xs text-[#6f88a8]">or</span>
        <div className="flex-1 h-px bg-[#1b2c46]" />
      </div>
      <button
        type="button"
        onClick={onClick}
        className="w-full py-2 px-4 rounded-lg bg-[#1b2c46] border border-[#223a5c] text-[#dff1ff] font-medium hover:bg-[#223a5c] transition-colors"
      >
        {label}
      </button>
    </>
  )
}

export function SignUpForm({
  onSent,
  onSwitchMode,
  leagueName,
  redirect = '/',
}: {
  onSent: (email: string) => void
  onSwitchMode: () => void
  leagueName?: string
  redirect?: string
}) {
  const [firstName, setFirstName] = useState('')
  const [lastName, setLastName] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    const error = await sendSignUpCode(firstName.trim(), lastName.trim(), email.trim().toLowerCase())
    if (error) {
      setError(error)
      setLoading(false)
      return
    }
    setLoading(false)
    onSent(email.trim().toLowerCase())
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 mt-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="signup-first" className="block text-sm text-[#8ba4c4] mb-1">
            First name
          </label>
          <input
            id="signup-first"
            type="text"
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            required
            className={inputClass}
            placeholder="Alex"
          />
        </div>
        <div>
          <label htmlFor="signup-last" className="block text-sm text-[#8ba4c4] mb-1">
            Last name
          </label>
          <input
            id="signup-last"
            type="text"
            value={lastName}
            onChange={(e) => setLastName(e.target.value)}
            required
            className={inputClass}
            placeholder="Smith"
          />
        </div>
      </div>
      <div>
        <label htmlFor="signup-email" className="block text-sm text-[#8ba4c4] mb-1">
          Email
        </label>
        <input
          id="signup-email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          className={inputClass}
          placeholder="you@example.com"
        />
      </div>
      {leagueName && (
        <p className="text-xs text-[#6f88a8]">
          You&apos;ll be able to request access to {leagueName} after creating your account.
        </p>
      )}
      {error && <p className="text-sm text-[#e2686f]">{error}</p>}
      <button
        type="submit"
        disabled={loading}
        className="w-full py-2 px-4 rounded bg-[#38bdf8] hover:bg-[#7dd3fc] text-[#05101d] font-bold disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        {loading ? 'Sending…' : 'Send code'}
      </button>
      <SocialSignIn redirect={redirect} />
      <OrSwitchMode label="I already have an account" onClick={onSwitchMode} />
    </form>
  )
}
