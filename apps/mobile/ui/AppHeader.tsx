// The bar at the top of the home and league screens (components/ui/navbar.tsx).
import { getInitials } from '@/lib/utils'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Image, Modal, Pressable, StyleSheet, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { supabase } from '~/lib/supabase'
import { clearCache } from '~/lib/useApi'
import { useAuth } from '~/providers/AuthProvider'
import { useNav } from '~/providers/NavProvider'
import { alpha, Button, color, Icon, type IconName, Label, radius, Row, T } from '~/ui'

const LOGO = require('../assets/logo.png')

export function AppHeader({ slug }: { slug?: string }) {
  const insets = useSafeAreaInsets()
  const { loading, userId } = useAuth()
  const { leagues, name, platformAdmin, reload } = useNav()
  const [open, setOpen] = useState(false)
  const current = leagues.find((l) => l.slug === slug)
  const switchFrom = leagues.length > 1 ? current : undefined
  // A league just created or joined is not in the list yet.
  const missing = !!userId && !!slug && !current
  useEffect(() => { if (missing) reload() }, [missing, slug, reload])
  const openMenu = () => { reload(); setOpen(true) }

  function go(action: () => void) {
    setOpen(false)
    action()
  }

  async function signOut() {
    await supabase.auth.signOut()
    await clearCache()
    router.dismissTo('/')
  }

  return (
    <View style={[s.bar, { paddingTop: insets.top }]}>
      <Row style={s.inner} gap={10}>
        <Pressable accessibilityRole="button" accessibilityLabel="Craft Football, all leagues" hitSlop={8} onPress={() => router.dismissTo('/')} style={s.brand}>
          <Image source={LOGO} style={{ width: 30, height: 30 }} />
          {!switchFrom && <T weight="heading" size={15} tone="text" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ letterSpacing: -0.3, flexShrink: 1 }}>Craft Football</T>}
        </Pressable>
        {switchFrom && (
          <>
            <View style={s.rule} />
            <Pressable accessibilityRole="button" accessibilityLabel={`Switch league, currently ${switchFrom.name}`} hitSlop={8} onPress={openMenu} style={s.switcher}>
              <Crest name={switchFrom.name} active />
              <T weight="heading" size={15} tone="text" numberOfLines={1} maxFontSizeMultiplier={1.2} style={{ flexShrink: 1, letterSpacing: -0.3 }}>{switchFrom.name}</T>
              <Icon name="chevron-down" tint={color.faint} />
            </Pressable>
          </>
        )}
        <View style={{ flex: 1 }} />
        {!loading && !userId && <Button small kind="outline" title="Log in" onPress={() => router.push('/sign-in')} />}
        <Button small title="Create" label="Create league" icon={<Icon name="plus" size={14} tint={color.skyInk} stroke={2.5} />} onPress={() => router.push('/new')} />
        {userId && (
          <Pressable accessibilityRole="button" accessibilityLabel={name ? `Account menu for ${name}` : 'Account menu'} hitSlop={5} onPress={openMenu} style={({ pressed }) => [s.avatar, pressed && { borderColor: color.sky }]}>
            <T weight="mono" size={11} tone="skyLight" maxFontSizeMultiplier={1.1}>{getInitials(name)}</T>
          </Pressable>
        )}
      </Row>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable accessibilityLabel="Close menu" style={s.backdrop} onPress={() => setOpen(false)} />
        <View style={[s.menu, { paddingBottom: insets.bottom + 12 }]}>
          <View style={{ paddingHorizontal: 8, gap: 4 }}>
            {name ? <T weight="medium" size={14} tone="text">{name}</T> : null}
            {current && <Label track={0.16}>{current.isAdmin ? 'Admin' : 'Member'}</Label>}
          </View>
          {leagues.length > 0 && (
            <View style={s.section}>
              <Label track={0.16} style={{ paddingHorizontal: 8, paddingBottom: 6 }}>Your leagues</Label>
              {leagues.map((l) => (
                <Pressable
                  key={l.slug}
                  accessibilityRole="button"
                  accessibilityState={{ selected: l.slug === slug }}
                  onPress={() => go(() => { if (l.slug !== slug) { router.dismissTo('/'); router.push(`/${l.slug}/overview`) } })}
                  style={[s.item, l.slug === slug && { backgroundColor: color.surface2 }]}
                >
                  <Crest name={l.name} active={l.slug === slug} />
                  <T weight="medium" size={13} tone="text" numberOfLines={1} style={{ flex: 1 }}>{l.name}</T>
                  {l.isAdmin && <Label size={8.5} track={0.14}>Admin</Label>}
                  {l.slug === slug && <Icon name="check" size={14} tint={color.sky} />}
                </Pressable>
              ))}
              <Item icon="layout-list" title="All leagues" onPress={() => go(() => router.dismissTo('/'))} />
            </View>
          )}
          <View style={s.section}>
            {platformAdmin && <Item icon="radar" title="Platform" onPress={() => go(() => router.push('/platform'))} />}
            <Item icon="settings" title="Account settings" onPress={() => go(() => router.push('/account'))} />
            <Item icon="log-out" title="Log out" onPress={() => go(signOut)} />
          </View>
        </View>
      </Modal>
    </View>
  )
}

function Item({ icon, title, onPress }: { icon: IconName; title: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [s.item, pressed && { backgroundColor: color.surface2 }]}>
      <Icon name={icon} />
      <T weight="heading" size={14} tone="text">{title}</T>
    </Pressable>
  )
}

function Crest({ name, active }: { name: string; active: boolean }) {
  return (
    <View style={[s.crest, active && { borderColor: alpha(color.sky, 40), backgroundColor: alpha(color.sky, 12) }]}>
      <T weight="mono" size={10} tone={active ? 'skyLight' : 'muted'} maxFontSizeMultiplier={1.1}>{getInitials(name)}</T>
    </View>
  )
}

const s = StyleSheet.create({
  bar: { backgroundColor: color.bg, borderBottomWidth: 1, borderColor: color.surface3 },
  inner: { height: 56, paddingHorizontal: 16 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 10, flexShrink: 1 },
  rule: { width: 1, height: 20, backgroundColor: color.borderStrong },
  switcher: { flexDirection: 'row', alignItems: 'center', gap: 8, flexShrink: 1 },
  avatar: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  crest: { width: 28, height: 28, borderRadius: radius.control, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  backdrop: { flex: 1, backgroundColor: 'rgba(3,7,16,.8)' },
  menu: { backgroundColor: color.surface, borderTopWidth: 1, borderColor: color.borderStrong, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingHorizontal: 12, paddingTop: 20, gap: 14 },
  section: { borderTopWidth: 1, borderColor: color.border, paddingTop: 12 },
  item: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 8, borderRadius: radius.control },
})
