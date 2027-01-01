// Sign in or create an account with an emailed code (components/AuthDialog.tsx
// and AuthForms.tsx). Opened with ?mode=signup&league=Name from a league's Join button.
import { router, Stack, useLocalSearchParams } from 'expo-router'
import { useEffect, useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { sendSignInCode, sendSignUpCode, signInWithPassword, verifyCode } from '~/lib/auth/signIn'
import { REVIEW_EMAIL } from '~/lib/env'
import { useAuth } from '~/providers/AuthProvider'
import { Button, color, Field, font, Icon, Row, Screen, T } from '~/ui'
import { SocialButtons } from '~/ui/SocialButtons'

export default function SignIn() {
  const { userId } = useAuth()
  const params = useLocalSearchParams<{ mode?: string; league?: string }>()
  const [mode, setMode] = useState<'signin' | 'signup'>(params.mode === 'signup' ? 'signup' : 'signin')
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
  const note = message && <T accessibilityLiveRegion="polite" size={13} tone={message.error ? 'red' : 'sky'}>{message.text}</T>

  if (sent) {
    return (
      <Screen>
        <Stack.Screen options={{ title: password ? 'Sign in' : 'Check your email' }} />
        <T tone="muted" style={s.intro}>
          {password ? 'Enter the demo account password.' : mode === 'signin'
            ? `If ${clean} has an account, we've sent it a 6-digit code.`
            : `Enter the 6-digit code we sent to ${clean}`}
        </T>
        {!password && <T tone="muted" style={s.intro}>No code after a minute? Check <T tone="text2">{clean}</T> is right, then resend.</T>}
        <Field
          label={password ? 'Password' : 'Code'}
          value={code}
          onChangeText={(v) => setCode(password ? v : v.replace(/\D/g, '').slice(0, 6))}
          secureTextEntry={password}
          keyboardType={password ? 'default' : 'number-pad'}
          textContentType={password ? 'password' : 'oneTimeCode'}
          autoComplete={password ? undefined : 'one-time-code'}
          placeholder={password ? undefined : '------'}
          style={password ? undefined : s.code}
          autoFocus
        />
        {note}
        <Button title={password ? 'Sign in' : 'Verify'} busy={busy} disabled={password ? !code : code.length !== 6} style={s.wide}
          onPress={() => run(() => (password ? signInWithPassword(clean, code) : verifyCode(clean, code)))} />
        <Row style={{ justifyContent: 'space-between' }}>
          <Pressable accessibilityRole="button" disabled={busy} hitSlop={12} onPress={() => { setSent(false); setCode(''); setMessage(null) }} style={s.link}>
            <Icon name="arrow-left" size={16} tint={color.text3} />
            <T weight="headingMedium" tone="text3">Back</T>
          </Pressable>
          {!password && (
            <Pressable accessibilityRole="button" disabled={busy} hitSlop={12} style={s.link}
              onPress={() => run(() => sendSignInCode(clean), () => setMessage({ error: false, text: 'Code resent. Check your email.' }))}>
              <T weight="headingMedium" tone="sky">Resend code</T>
            </Pressable>
          )}
        </Row>
      </Screen>
    )
  }

  return (
    <Screen>
      <Stack.Screen options={{ title: mode === 'signin' ? 'Sign in' : 'Create account' }} />
      <T tone="muted" style={s.intro}>
        {mode === 'signin' ? 'Sign in to access your leagues.'
          : params.league ? `Create an account to request access to ${params.league}.`
          : 'Create your Craft Football account.'}
      </T>
      {mode === 'signup' && (
        <Row gap={12}>
          <View style={{ flex: 1 }}><Field label="First name" value={first} onChangeText={setFirst} textContentType="givenName" placeholder="Alex" /></View>
          <View style={{ flex: 1 }}><Field label="Last name" value={last} onChangeText={setLast} textContentType="familyName" placeholder="Smith" /></View>
        </Row>
      )}
      <Field label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoCorrect={false} textContentType="emailAddress" placeholder="you@example.com" />
      {note}
      <Button title={password ? 'Continue' : 'Send code'} busy={busy} disabled={!ready} style={s.wide}
        onPress={() => (password ? setSent(true) : run(send, () => setSent(true)))} />
      <SocialButtons />
      <Row gap={12}>
        <View style={s.rule} />
        <T size={12} tone="faint">or</T>
        <View style={s.rule} />
      </Row>
      <Pressable accessibilityRole="button" onPress={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setMessage(null) }}
        style={({ pressed }) => [s.switch, pressed && { backgroundColor: color.borderStrong }]}>
        <T weight="headingMedium" size={16}>{mode === 'signin' ? 'Create account' : 'I already have an account'}</T>
      </Pressable>
    </Screen>
  )
}

const s = StyleSheet.create({
  intro: { lineHeight: 21 },
  wide: { minHeight: 44 },
  code: { textAlign: 'center', fontFamily: font.mono, fontSize: 20, letterSpacing: 10 },
  link: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  rule: { flex: 1, height: 1, backgroundColor: color.border },
  switch: { minHeight: 44, alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: color.borderStrong, borderRadius: 8, backgroundColor: color.border },
})
