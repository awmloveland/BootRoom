import * as AppleAuthentication from 'expo-apple-authentication'
import { useState } from 'react'
import { signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID } from '~/lib/env'
import { Button, Notice, T } from '~/ui'
import { GoogleIcon } from '~/ui/GoogleIcon'

export function SocialButtons() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(signIn: () => Promise<string | null>) {
    if (busy) return
    setBusy(true)
    setError(null)
    setError(await signIn())
    setBusy(false)
  }

  return (
    <>
      <AppleAuthentication.AppleAuthenticationButton
        buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
        buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
        cornerRadius={10}
        style={{ height: 46 }}
        onPress={() => run(signInWithApple)}
      />
      {GOOGLE_WEB_CLIENT_ID ? <Button kind="outline" title="Continue with Google" icon={<GoogleIcon />} busy={busy} onPress={() => run(signInWithGoogle)} /> : null}
      <T tone="faint" size={12} center>Already in a league? Use the same email as before.</T>
      <Notice tone="red">{error}</Notice>
    </>
  )
}
