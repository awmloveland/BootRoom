// How do you want to start? Two equal ways in: run a league, or join one.
import type { AppLeague, HomePendingLeague } from '@/lib/appTypes'
import { formatKickoffTime } from '@/lib/dates'
import * as Clipboard from 'expo-clipboard'
import { router } from 'expo-router'
import { useRef, useState } from 'react'
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import Svg, { Circle, G, Path, Rect } from 'react-native-svg'
import { api } from '~/lib/api'
import { readPasted } from '~/lib/inviteLink'
import { openLeague } from '~/lib/lastLeague'
import { supabase } from '~/lib/supabase'
import { getInitials } from '@/lib/utils'
import { useAuth } from '~/providers/AuthProvider'
import { useNav } from '~/providers/NavProvider'
import { alpha, Button, color, font, H, Icon, ListRow, Notice, Panel, Row, T } from '~/ui'
import { Brand, CornerLight, TallButton } from '~/ui/Brand'
import { Glow } from '~/ui/Glow'
import { goBack, RoundButton, useHeaderTop } from '~/ui/Page'
import { Badge } from '~/ui/Widget'

interface Found { name: string; detail: string | null; go: () => void; verb: string }

/** With `onAccount` this is home for someone signed in who has no league yet. */
export function Start({ pending = [], onAccount }: { pending?: HomePendingLeague[]; onAccount?: () => void }) {
  const insets = useSafeAreaInsets()
  const top = useHeaderTop()
  const { userId } = useAuth()
  const { name } = useNav()

  function startLeague() {
    router.push('/new')
    if (!userId) router.push('/sign-in')
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={{ flex: 1, backgroundColor: color.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, paddingHorizontal: 20, paddingBottom: Math.max(insets.bottom, 12) + 12 }}>
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 240 }}><CornerLight /></View>
        <View style={{ height: 44, marginTop: top, alignItems: 'center', justifyContent: 'center' }}>
          {onAccount ? null : <View style={{ position: 'absolute', left: 0 }}><RoundButton icon="chevron-left" label="Back" onPress={goBack} /></View>}
          <Brand />
          {onAccount ? <View style={{ position: 'absolute', right: 0 }}><RoundButton initials={getInitials(name)} label="Your account" onPress={onAccount} /></View> : null}
        </View>
        <H size={34} maxFontSizeMultiplier={1.2} style={{ lineHeight: 35, letterSpacing: -1.4, marginTop: 30 }}>How do you want to start?</H>

        <View style={{ gap: 16, marginTop: 26, marginBottom: 24 }}>
          {pending.length > 0 && (
            <Panel title="Waiting to join">
              {pending.map((l, i) => <ListRow key={l.id} line={i > 0} title={l.name} sub="An admin has to let you in." right={<Badge kind="warning">Waiting</Badge>} onPress={() => openLeague(l.slug)} />)}
            </Panel>
          )}
          <Way tint={color.sky} title="I run a game" text="Set up your league, add your players and pick fair teams." picture={<PitchPicture />}>
            <Button title="Start a league" onPress={startLeague} style={s.button} />
          </Way>
          <Invite />
        </View>

        <View style={{ flex: 1 }} />
        {!userId && <TallButton title="I already have an account" outline onPress={() => router.push('/sign-in')} />}
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

function Way({ tint, title, text, picture, children }: { tint: string; title: string; text: string; picture?: React.ReactNode; children: React.ReactNode }) {
  return (
    <View style={[s.way, { borderColor: alpha(tint, 45) }]}>
      <Glow spots={[{ tint, opacity: 0.2, x: '0%', y: '0%', r: '75%' }]} />
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={{ flex: 1, gap: 5 }}>
          <H size={22} style={{ letterSpacing: -0.77 }}>{title}</H>
          <T size={14.5} style={{ color: '#a9bfda', lineHeight: 20 }}>{text}</T>
        </View>
        {picture}
      </Row>
      {children}
    </View>
  )
}

function Invite() {
  const { userId } = useAuth()
  const [text, setText] = useState('')
  const [found, setFound] = useState<Found | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const latest = useRef('')

  async function look(value: string) {
    setText(value)
    setError(null)
    latest.current = value
    const pasted = readPasted(value)
    if (!pasted) return false
    setBusy(true)
    try {
      let slug = pasted.kind === 'league' ? pasted.slug : ''
      if (pasted.kind === 'invite') {
        const { data, error: failed } = await supabase.rpc('preview_invite', { invite_token: pasted.token })
        if (failed) throw new Error('Could not check the link. Check your connection.')
        slug = (Array.isArray(data) && (data[0] as { league_slug?: string } | undefined)?.league_slug) || ''
        if (!slug) throw new Error('That invite has been used or has run out. Ask for a new one.')
      }
      const { league } = await api<AppLeague>(`/api/app/league/${encodeURIComponent(slug)}`)
      if (latest.current !== value) return true
      setFound({
        name: league.name,
        detail: league.day ? [`Every ${league.day}`, formatKickoffTime(league.kickoff_time)].filter(Boolean).join(', ') : league.location,
        verb: pasted.kind === 'invite' ? 'Join' : 'Open',
        go: () => {
          if (pasted.kind === 'league') return openLeague(slug)
          router.push(`/invite?token=${pasted.token}`)
          if (!userId) router.push('/sign-in')
        },
      })
    } catch (err) {
      if (latest.current === value) setError(err instanceof Error ? err.message : 'Could not find that league.')
    }
    setBusy(false)
    return true
  }

  async function paste() {
    const copied = await Clipboard.getStringAsync().catch(() => '')
    if (!(await look(copied))) setError(copied ? 'That is not an invite link. Copy the whole link and try again.' : 'Nothing copied yet. Copy the link, then tap Paste.')
  }

  if (found) {
    return (
      <Way tint={color.violet} title="I’ve got an invite" text="We found your league.">
        <View style={{ gap: 10 }}>
          <Row gap={12} style={s.found}>
            <View style={s.trophy}><Icon name="trophy" size={22} tint={color.violetLight} /></View>
            <View style={{ flex: 1, gap: 2 }}>
              <H header={false} size={17} numberOfLines={1}>{found.name}</H>
              {found.detail ? <T tone="muted" numberOfLines={1}>{found.detail}</T> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Use another link" onPress={() => { setFound(null); setText('') }} style={s.clear}>
              <Icon name="x" size={18} tint={color.muted} stroke={2.2} />
            </Pressable>
          </Row>
          <Button kind="violet" title={`${found.verb} ${found.name}`} onPress={found.go} style={s.button} />
        </View>
      </Way>
    )
  }

  return (
    <Way tint={color.violet} title="I’ve got an invite" text="Join your league with the link your organiser sent you." picture={<InvitePicture />}>
      <View style={{ gap: 10 }}>
        <Row>
          <TextInput accessibilityLabel="Invite link" placeholder="Invite link" placeholderTextColor={color.faint} value={text} onChangeText={look} autoCapitalize="none" autoCorrect={false}
            keyboardType={Platform.OS === 'ios' ? 'url' : 'default'} keyboardAppearance="dark" selectionColor={color.violet} style={s.input} />
          <Button kind="violet" title="Paste" busy={busy} icon={<Icon name="copy" size={17} tint={color.skyInk} stroke={2.2} />} onPress={paste} style={[s.button, { paddingHorizontal: 20 }]} />
        </Row>
        {error ? <View><Notice tone="warning">{error}</Notice></View> : null}
      </View>
    </Way>
  )
}

function PitchPicture() {
  return (
    <Svg width={92} height={66} viewBox="0 0 92 66">
      <G fill="none" stroke={color.skyLight} strokeOpacity={0.55} strokeWidth={1.5}>
        <Rect x={1} y={1} width={90} height={64} rx={8} fill={color.surface} />
        <Path d="M46 1 V65" />
        <Circle cx={46} cy={33} r={10} />
      </G>
      {[[14, 33], [29, 16], [29, 50]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={6.5} fill={color.sky} />)}
      {[[78, 33], [63, 16], [63, 50]].map(([x, y]) => <Circle key={`${x}${y}`} cx={x} cy={y} r={6.5} fill={color.violet} />)}
    </Svg>
  )
}

function InvitePicture() {
  return (
    <Svg width={92} height={66} viewBox="0 0 92 66">
      <Path d="M12 3 H80 a10 10 0 0 1 10 10 V41 a10 10 0 0 1 -10 10 H30 L16 63 V51 H12 a10 10 0 0 1 -10 -10 V13 a10 10 0 0 1 10 -10 Z" fill="#1a1838" stroke={color.violet} strokeOpacity={0.75} strokeWidth={1.5} />
      <Rect x={12} y={13} width={28} height={28} rx={7} fill={color.violet} />
      <G transform="translate(18 19) scale(.67)" fill="none" stroke={color.skyInk} strokeWidth={2.8} strokeLinecap="round" strokeLinejoin="round">
        <Path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
        <Path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
      </G>
      <Rect x={48} y={18} width={32} height={5} rx={2.5} fill={color.violetLight} />
      <Rect x={48} y={30} width={21} height={5} rx={2.5} fill={color.violetLight} opacity={0.55} />
    </Svg>
  )
}

const s = StyleSheet.create({
  way: { gap: 16, borderWidth: 1, borderRadius: 20, backgroundColor: color.surface, overflow: 'hidden', paddingHorizontal: 18, paddingTop: 20, paddingBottom: 18 },
  button: { minHeight: 50, borderRadius: 12 },
  input: { flex: 1, minWidth: 0, height: 50, borderWidth: 1, borderColor: '#4a4580', borderRadius: 12, backgroundColor: color.surface2, paddingHorizontal: 14, color: color.text, fontSize: 16, fontFamily: font.body },
  found: { borderWidth: 1, borderColor: '#4a4580', borderRadius: 12, backgroundColor: color.surface2, paddingVertical: 11, paddingLeft: 12, paddingRight: 4 },
  trophy: { width: 46, height: 46, borderRadius: 13, borderWidth: 1, borderColor: alpha(color.violet, 40), backgroundColor: alpha(color.violet, 12), alignItems: 'center', justifyContent: 'center' },
  clear: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
})
