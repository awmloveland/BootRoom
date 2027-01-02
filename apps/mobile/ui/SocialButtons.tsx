import { useState } from 'react'
import { ActivityIndicator, Platform, Pressable, StyleSheet, View } from 'react-native'
import { signInWithApple, signInWithGoogle } from '~/lib/auth/signIn'
import { GOOGLE_WEB_CLIENT_ID } from '~/lib/env'
import { color, Notice, radius, Row, Rule } from '~/ui'
import { AppleIcon, GoogleIcon } from '~/ui/BrandIcons'

/** Apple and Google by their logos alone, under an "or" rule. Nothing at all where the phone has neither. */
export function SocialButtons({ onStart, onDone }: { onStart?: () => void; onDone: () => Promise<void> }) {
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const ways = [
    ...(Platform.OS === 'ios' ? [{ name: 'Apple', signIn: signInWithApple, logo: <AppleIcon /> }] : []),
    ...(GOOGLE_WEB_CLIENT_ID ? [{ name: 'Google', signIn: signInWithGoogle, logo: <GoogleIcon size={24} /> }] : []),
  ]
  if (ways.length === 0) return null

  async function run(name: string, signIn: () => Promise<string | null>) {
    onStart?.()
    setBusy(name)
    setError(null)
    const failed = await signIn()
    if (failed) setError(failed)
    else await onDone()
    setBusy(null)
  }

  return (
    <View style={{ gap: 16, marginTop: 8 }}>
      <Rule>or continue with</Rule>
      <Row gap={10}>
        {ways.map(({ name, signIn, logo }) => (
          <Pressable key={name} accessibilityRole="button" accessibilityLabel={`Continue with ${name}`} accessibilityState={{ busy: busy === name, disabled: !!busy }} disabled={!!busy}
            onPress={() => run(name, signIn)} style={({ pressed }) => [s.button, pressed && { backgroundColor: '#d9dfe7', transform: [{ scale: 0.98 }] }]}>
            {busy === name ? <ActivityIndicator color="#000" /> : logo}
          </Pressable>
        ))}
      </Row>
      <Notice tone="redText">{error}</Notice>
    </View>
  )
}

const s = StyleSheet.create({
  button: { flex: 1, height: 52, borderRadius: radius.tile, backgroundColor: '#fff', alignItems: 'center', justifyContent: 'center' },
})
