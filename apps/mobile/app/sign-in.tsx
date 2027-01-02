// Logging in, and with `?new=1` creating an account: an email, then the code we
// send to it. Finishing goes back to whatever asked for it.
import type { AccountData } from '@/lib/appTypes'
import { router, useLocalSearchParams } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { api } from '~/lib/api'
import { sendCode, signInWithPassword, verifyCode, WRONG_CODE } from '~/lib/auth/signIn'
import { REVIEW_EMAIL, SITE_URL } from '~/lib/env'
import { supabase } from '~/lib/supabase'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Field, Row, T } from '~/ui'
import { FrontPage } from '~/ui/Brand'
import { CodeField } from '~/ui/CodeField'
import { NameForm } from '~/ui/NameForm'
import { goBack } from '~/ui/Page'
import { SocialButtons } from '~/ui/SocialButtons'

type Step = 'email' | 'code' | 'password' | 'name'

const Problem = ({ children }: { children: string | null }) => (children ? <T accessibilityLiveRegion="polite" size={15} tone="redText" style={{ lineHeight: 21 }}>{children}</T> : null)
const Intro = ({ children }: { children: React.ReactNode }) => <T size={16} tone="muted" style={{ marginTop: 9, lineHeight: 22 }}>{children}</T>

export default function SignIn() {
  const { new: fresh } = useLocalSearchParams<{ new?: string }>()
  const { userId } = useAuth()
  const creating = fresh === '1'
  const [step, setStep] = useState<Step>('email')
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [sentAgain, setSentAgain] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const clean = email.trim().toLowerCase()
  const named = !!first.trim() && !!last.trim()

  // A link straight here, already signed in.
  useEffect(() => { if (userId && step === 'email' && !busy) finish() }, [userId])

  /** Signed in, unless the Apple or Google sheet was closed. They may not have given us a name. */
  async function finish() {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    const account = await api<AccountData>('/api/app/account').catch(() => null)
    if (account && !account.firstName.trim()) setStep('name')
    else goBack()
  }

  async function run(action: () => Promise<string | null>, then: () => unknown) {
    setBusy(true)
    setError(null)
    const failed = await action()
    if (failed) setError(failed)
    else await then()
    setBusy(false)
  }

  function start() {
    if (!creating && REVIEW_EMAIL && clean === REVIEW_EMAIL) return setStep('password')
    return run(() => sendCode(clean, creating ? { first: first.trim(), last: last.trim() } : undefined), () => { setCode(''); setSentAgain(false); setStep('code') })
  }

  /** The account exists by now if it is going to, so a mistyped email never makes one here. */
  const resend = () => run(() => sendCode(clean), () => { setCode(''); setSentAgain(true) })

  const verify = (entered: string) => run(() => verifyCode(clean, entered), finish)

  function typeCode(entered: string) {
    setCode(entered)
    setError(null)
    if (entered.length === 6 && entered !== code) verify(entered)
  }

  const startAgain = () => { setStep('email'); setError(null); setPassword('') }

  if (step === 'name') {
    return (
      <FrontPage key="name" title="What’s your name?">
        <Intro>Use the name your teammates know you by.</Intro>
        <View style={{ gap: 12, marginTop: 24 }}><NameForm fresh title="Continue" onSaved={goBack} /></View>
      </FrontPage>
    )
  }

  if (step === 'password') {
    return (
      <FrontPage key="password" title="Enter your password" back={startAgain}>
        <Intro>{clean}</Intro>
        <View style={{ gap: 12, marginTop: 24 }}>
          <Field label="Password" value={password} onChangeText={setPassword} secureTextEntry textContentType="password" autoComplete="current-password" autoFocus />
          <Problem>{error}</Problem>
          <Button title="Log in" busy={busy} busyTitle="Logging you in" disabled={!password} onPress={() => run(() => signInWithPassword(clean, password), finish)} />
        </View>
      </FrontPage>
    )
  }

  if (step === 'code') {
    const who = <T weight="medium" size={16} tone="text">{clean}</T>
    const wrong = error === WRONG_CODE
    return (
      <FrontPage key="code" title="Check your email" back={startAgain}>
        <Intro>{creating ? <>Enter the 6-digit code we sent to {who}.</> : <>If {who} has an account, we’ve sent it a 6-digit code.</>}</Intro>
        <View style={{ gap: 12, marginTop: 24 }}>
          <CodeField value={code} onChange={typeCode} wrong={wrong} disabled={busy} />
          <Problem>{error}</Problem>
          {wrong && !busy ? <Button title="Send a new code" onPress={resend} /> : (
            <>
              <Button title="Log in" busy={busy} busyTitle={code.length === 6 ? 'Logging you in' : 'Sending your code'} disabled={code.length !== 6} onPress={() => verify(code)} style={{ marginTop: 4 }} />
              {!busy && (
                <Row style={{ justifyContent: 'space-between' }}>
                  <T size={15} tone="muted" accessibilityLiveRegion="polite" style={{ flexShrink: 1 }}>{sentAgain ? 'New code sent. It lasts 10 minutes.' : 'It lasts 10 minutes.'}</T>
                  <Button small kind="link" title="Send a new code" onPress={resend} style={{ paddingHorizontal: 0 }} />
                </Row>
              )}
            </>
          )}
        </View>
      </FrontPage>
    )
  }

  return (
    <FrontPage
      key="email"
      title={creating ? 'Create an account' : 'Log in'}
      footer={(
        <Row gap={6} style={{ justifyContent: 'center', flexWrap: 'wrap' }}>
          <T size={16} tone="muted">{creating ? 'Been here before?' : 'New here?'}</T>
          <Button small kind="link" title={creating ? 'Log in' : 'Create an account'} onPress={() => { setError(null); router.setParams({ new: creating ? undefined : '1' }) }} style={{ paddingHorizontal: 0 }} />
        </Row>
      )}
    >
      <View style={{ gap: 12, marginTop: 24 }}>
        {creating && (
          <Row gap={10}>
            <View style={{ flex: 1 }}><Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" autoComplete="given-name" maxLength={40} style={{ minHeight: 52, borderRadius: 14 }} /></View>
            <View style={{ flex: 1 }}><Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" autoComplete="family-name" maxLength={40} style={{ minHeight: 52, borderRadius: 14 }} /></View>
          </Row>
        )}
        <Field label="Email" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false}
          textContentType="emailAddress" autoComplete="email" style={{ minHeight: 52, borderRadius: 14 }} />
        <Button title="Email me a code" busy={busy} busyTitle="Sending your code" disabled={!/^\S+@\S+\.\S+$/.test(clean) || (creating && !named)} onPress={start} />
        <Problem>{error}</Problem>
        {!creating && <T size={14.5} tone="muted" center>No password needed. Use the same email as before.</T>}
        <SocialButtons onDone={finish} />
        {creating && <T size={13} tone="faint" center accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)} style={{ marginTop: 4 }}>How we look after your details</T>}
      </View>
    </FrontPage>
  )
}
