import * as AppleAuthentication from 'expo-apple-authentication'
import { useState } from 'react'
import { Platform, Pressable, StyleSheet, View } from 'react-native'
import { signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID } from '~/lib/env'
import { color, T } from '~/ui'
import { GoogleIcon } from '~/ui/GoogleIcon'

const APPLE = Platform.OS === 'ios'
const GOOGLE = !!GOOGLE_WEB_CLIENT_ID

/** "Continue with Apple / Google", or nothing while neither is available (components/SocialSignIn.tsx). */
export function SocialButtons() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  if (!APPLE && !GOOGLE) return null

  async function run(signIn: () => Promise<string | null>) {
    if (busy) return
    setBusy(true)
    setError(null)
    setError(await signIn())
    setBusy(false)
  }

  return (
    <View style={{ gap: 8 }}>
      {APPLE && (
        <AppleAuthentication.AppleAuthenticationButton
          buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
          buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
          cornerRadius={8}
          style={{ height: 44 }}
          onPress={() => run(signInWithApple)}
        />
      )}
      {GOOGLE && (
        <Pressable accessibilityRole="button" accessibilityState={{ disabled: busy }} disabled={busy} onPress={() => run(signInWithGoogle)}
          style={({ pressed }) => [s.google, (pressed || busy) && { opacity: 0.6 }]}>
          <GoogleIcon />
          <T weight="heading" size={16} tone="skyInk">{busy ? 'Opening…' : 'Continue with Google'}</T>
        </Pressable>
      )}
      <T tone="faint" size={12} center>Already in a league? Use the same email as before.</T>
      {error ? <T accessibilityLiveRegion="polite" size={13} tone="red" center>{error}</T> : null}
    </View>
  )
}

const s = StyleSheet.create({
  google: { minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 10, borderRadius: 8, backgroundColor: color.text, paddingHorizontal: 16 },
})
