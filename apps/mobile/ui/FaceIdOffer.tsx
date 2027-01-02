// "Skip the code next time": one page, shown once after logging in.
import { useEffect, useState } from 'react'
import { ScrollView, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { offered, turnOn, useFaceKind } from '~/lib/auth/faceId'
import { Button, color, H, Icon, Notice, T } from '~/ui'
import { Brand, CornerLight } from '~/ui/Brand'
import { useHeaderTop } from '~/ui/Page'

export function FaceIdOffer({ userId, onDone }: { userId: string; onDone: () => void }) {
  const kind = useFaceKind()
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => { offered(userId) }, [userId])

  if (!kind) return <View style={s.page} />

  async function use() {
    setBusy(true)
    setError(null)
    const result = await turnOn(kind!)
    setBusy(false)
    if (result.done) onDone()
    else setError(result.error)
  }

  return (
    <View style={s.page}>
      <CornerLight />
      <ScrollView alwaysBounceVertical={false} contentContainerStyle={{ flexGrow: 1, paddingTop: top, paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 4 }}>
        <View style={{ height: 44, alignItems: 'center', justifyContent: 'center' }}><Brand /></View>
        <View style={s.picture}>
          <View style={s.tile}><Icon name={kind.face ? 'face-id' : 'fingerprint'} size={92} tint={color.sky} stroke={kind.face ? 1.3 : 1.5} /></View>
        </View>
        <H size={35} maxFontSizeMultiplier={1.2} style={{ lineHeight: 37, letterSpacing: -1.4 }}>{'Skip the code\nnext time'}</H>
        <T size={16.5} tone="muted" style={{ lineHeight: 24, marginTop: 11, marginBottom: 24 }}>{kind.offer}</T>
        <Notice tone="redText">{error}</Notice>
        <Button title={kind.use} busy={busy} onPress={use} style={error ? { marginTop: 12 } : undefined} />
        <Button kind="link" title="Not now" disabled={busy} onPress={onDone} style={{ marginTop: 6 }} />
      </ScrollView>
    </View>
  )
}

const s = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.bg },
  picture: { flexGrow: 1, minHeight: 220, paddingVertical: 24, alignItems: 'center', justifyContent: 'center' },
  tile: {
    width: 172, height: 172, borderRadius: 44, alignItems: 'center', justifyContent: 'center',
    backgroundColor: color.surface3, borderWidth: 1, borderColor: color.borderActive, boxShadow: '0 24px 54px rgba(0,0,0,.55)',
  },
})
