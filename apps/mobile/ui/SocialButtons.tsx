import * as AppleAuthentication from 'expo-apple-authentication'
import { useState } from 'react'
import { Platform, View } from 'react-native'
import { signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID } from '~/lib/env'
import { Button, Notice, radius } from '~/ui'
import { GoogleIcon } from '~/ui/GoogleIcon'

export function SocialButtons({ onDone }: { onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(signIn: () => Promise<string | null>) {
    if (busy) return
    setBusy(true)
    setError(null)
    const failed = await signIn()
    if (failed) setError(failed)
    else await onDone()
    setBusy(false)
  }

  return (
    <View style={{ gap: 9 }}>
      {Platform.OS === 'ios' ? (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={radius.control}
          style={{ height: 48 }}
          onPress={() => run(signInWithApple)}
        />
      ) : null}
      {GOOGLE_WEB_CLIENT_ID ? <Button kind="outline" title="Continue with Google" icon={<GoogleIcon />} busy={busy} onPress={() => run(signInWithGoogle)} /> : null}
      <Notice tone="redLight">{error}</Notice>
    </View>
  )
}
