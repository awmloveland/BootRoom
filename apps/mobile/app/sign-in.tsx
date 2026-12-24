import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { sendSignInCode, sendSignUpCode, signInWithPassword, verifyCode } from '~/lib/auth/signIn'
import { REVIEW_EMAIL } from '~/lib/env'
import { useAuth } from '~/providers/AuthProvider'
import { Button, Field, Notice, Row, Screen, T } from '~/ui'
import { SocialButtons } from '~/ui/SocialButtons'

export default function SignIn() {
  const { userId } = useAuth()
  const [mode, setMode] = useState<'signin' | 'signup'>('signin')
  const [sent, setSent] = useState(false)
  const [first, setFirst] = useState('')
  const [last, setLast] = useState('')
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null)

  // Signed in by any route: close the sheet and return to what was underneath.
  useEffect(() => {
    if (userId) {
      if (router.canGoBack()) router.back()
      else router.replace('/')
    }
  }, [userId])

  const clean = email.trim().toLowerCase()
  const password = !!REVIEW_EMAIL && clean === REVIEW_EMAIL
  const ready = clean.includes('@') && (mode === 'signin' || (first.trim() !== '' && last.trim() !== ''))

  async function run(action: () => Promise<string | null>, then?: () => void) {
    setBusy(true)
    setMessage(null)
    const error = await action()
    setBusy(false)
    if (error) setMessage({ error: true, text: error })
    else then?.()
  }

  const send = () => (mode === 'signin' ? sendSignInCode(clean) : sendSignUpCode(first.trim(), last.trim(), clean))

  if (sent) {
    return (
      <Screen>
        <T tone="muted">
          {password ? 'Enter the demo account password.' : mode === 'signin'
            ? `If ${clean} has an account, we've sent it a 6-digit code.`
            : `Enter the 6-digit code we sent to ${clean}`}
        </T>
        <Field
          label={password ? 'Password' : 'Code'}
          value={code}
          onChangeText={(v) => setCode(password ? v : v.replace(/\D/g, '').slice(0, 6))}
          secureTextEntry={password}
          keyboardType={password ? 'default' : 'number-pad'}
          textContentType={password ? 'password' : 'oneTimeCode'}
          autoFocus
        />
        <Button title="Sign in" busy={busy} disabled={password ? !code : code.length !== 6}
          onPress={() => run(() => (password ? signInWithPassword(clean, code) : verifyCode(clean, code)))} />
        <Row>
          <Button small kind="quiet" title="Back" onPress={() => { setSent(false); setCode(''); setMessage(null) }} />
          {!password && (
            <Button small kind="quiet" title="Resend code" disabled={busy}
              onPress={() => run(() => sendSignInCode(clean), () => setMessage({ error: false, text: 'Code resent. Check your email.' }))} />
          )}
        </Row>
        <Notice tone={message?.error ? 'red' : 'sky'}>{message?.text}</Notice>
      </Screen>
    )
  }

  return (
    <Screen>
      <SocialButtons />
      <T tone="faint" center>or</T>
      {mode === 'signup' && (
        <Row>
          <Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" />
          <Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" />
        </Row>
      )}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" />
      <Button title={password ? 'Continue' : 'Send code'} busy={busy} disabled={!ready}
        onPress={() => (password ? setSent(true) : run(send, () => setSent(true)))} />
      <Button kind="outline" title={mode === 'signin' ? 'Create account' : 'I already have an account'}
        onPress={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(null) }} />
      <Notice tone="red">{message?.text}</Notice>
    </Screen>
  )
}
