// Logging in and signing up, as one panel over whatever asked for it. Closing it goes back there.
import type { AccountData } from '@/lib/appTypes'
import { router } from 'expo-router'
import * as WebBrowser from 'expo-web-browser'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { api } from '~/lib/api'
import { sendCode, signInWithPassword, verifyCode } from '~/lib/auth/signIn'
import { REVIEW_EMAIL, SITE_URL } from '~/lib/env'
import { supabase } from '~/lib/supabase'
import { useAuth } from '~/providers/AuthProvider'
import { Button, color, Field, Notice, Row, T } from '~/ui'
import { NameForm } from '~/ui/NameForm'
import { goBack } from '~/ui/Page'
import { SheetPanel } from '~/ui/Sheet'
import { SocialButtons } from '~/ui/SocialButtons'

type Step = 'start' | 'code' | 'name'

export default function SignIn() {
  // Opened by a link, there is no page behind the panel to show through.
  return <View style={{ flex: 1, backgroundColor: router.canGoBack() ? undefined : color.bg }}><Steps /></View>
}

function Steps() {
  const { userId } = useAuth()
  const [step, setStep] = useState<Step>('start')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  const clean = email.trim().toLowerCase()
  const password = !!REVIEW_EMAIL && clean === REVIEW_EMAIL

  // A link straight here, already signed in.
  useEffect(() => { if (userId && step === 'start' && !busy) finish() }, [userId])

  /** Signed in, unless the Apple or Google sheet was closed. Someone new may still need a name. */
  async function finish() {
    const { data } = await supabase.auth.getSession()
    if (!data.session) return
    const account = await api<AccountData>('/api/app/account').catch(() => null)
    if (account && !account.firstName.trim()) setStep('name')
    else goBack()
  }

  async function run(action: () => Promise<string | null>, then: () => unknown) {
    setBusy(true)
    setMessage(null)
    const error = await action()
    if (error) setMessage({ error: true, text: error })
    else await then()
    setBusy(false)
  }

  if (step === 'name') {
    return (
      <SheetPanel key="name" title="What’s your name?" meta="Use the name your teammates know you by." onClose={goBack}>
        <NameForm fresh title="Continue" onSaved={goBack} />
      </SheetPanel>
    )
  }

  if (step === 'code') {
    return (
      <SheetPanel key="code" title={password ? 'Enter your password' : 'Check your email'} meta={password ? clean : `We sent a 6-digit code to ${clean}.`} onClose={goBack}>
        <Field
          label={password ? 'Password' : 'Code'}
          value={code}
          onChangeText={(v) => setCode(password ? v : v.replace(/\D/g, '').slice(0, 6))}
          secureTextEntry={password}
          keyboardType={password ? 'default' : 'number-pad'}
          textContentType={password ? 'password' : 'oneTimeCode'}
          autoComplete={password ? 'current-password' : 'one-time-code'}
          autoFocus
        />
        <Button title="Log in" busy={busy} disabled={password ? !code : code.length !== 6}
          onPress={() => run(() => (password ? signInWithPassword(clean, code) : verifyCode(clean, code)), finish)} />
        <Row style={{ justifyContent: 'center' }}>
          <Button small kind="link" title="Change email" onPress={() => { setStep('start'); setCode(''); setMessage(null) }} />
          {!password && (
            <Button small kind="link" title="Send it again" disabled={busy}
              onPress={() => run(() => sendCode(clean), () => setMessage({ error: false, text: 'Sent. Check your email.' }))} />
          )}
        </Row>
        <Notice tone={message?.error ? 'redLight' : 'sky'}>{message?.text}</Notice>
      </SheetPanel>
    )
  }

  return (
    <SheetPanel key="start" title="Log in or sign up" meta="New here? The same buttons make your account." onClose={goBack}>
      <SocialButtons onDone={finish} />
      <Row gap={12}>
        <View style={s.rule} />
        <T tone="muted">or use your email</T>
        <View style={s.rule} />
      </Row>
      <Field label="Email address" placeholder="you@example.com" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" autoComplete="email" />
      <Button title={password ? 'Continue' : 'Email me a code'} busy={busy} disabled={!/^\S+@\S+\.\S+$/.test(clean)}
        onPress={() => (password ? setStep('code') : run(() => sendCode(clean), () => setStep('code')))} />
      <Notice tone="redLight">{message?.text}</Notice>
      <T size={13} tone="faint" center accessibilityRole="link" onPress={() => WebBrowser.openBrowserAsync(`${SITE_URL}/privacy`)}>How we look after your details</T>
    </SheetPanel>
  )
}

const s = StyleSheet.create({ rule: { flex: 1, height: 1, backgroundColor: color.borderStrong } })
