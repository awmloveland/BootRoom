// Settings → Members: invite links, people waiting for an admin, and the members
// (components/LeagueSettings, PendingReviewList, ReviewCard and AdminMemberTable).
import type { AppLeagueSettings } from '@/lib/appTypes'
import { buildReviewItems, gamesLabel, initialPlaysAs, reviewProblem } from '@/lib/review'
import type { LeagueMember, PlayerAttribute, PlaysAs, ReviewItem } from '@/lib/types'
import { getInitials, timeAgo } from '@/lib/utils'
import * as Clipboard from 'expo-clipboard'
import { useState } from 'react'
import { Pressable, StyleSheet, View } from 'react-native'
import { api, errorText } from '~/lib/api'
import { useWrite } from '~/lib/useWrite'
import { alpha, Button, color, Field, Icon, Label, radius, Row, T } from '~/ui'
import { PlayerPill, Segments } from '~/ui/controls'
import { Dialog } from '~/ui/Dialog'
import { PlayerClaimPicker } from '~/ui/PlayerPicker'
import { send } from '~/ui/share'
import { Badge, Widget } from '~/ui/Widget'

type InviteRole = 'member' | 'admin'
type Reload = () => Promise<unknown>

export function MemberSettings({ leagueId, leagueName, data, reload }: { leagueId: string; leagueName: string; data: AppLeagueSettings; reload: Reload }) {
  const items = buildReviewItems(data.requests, data.claims)
  return (
    <View style={{ gap: 24 }}>
      <Widget title="Invite links" bodyStyle={s.flush}>
        <InviteRow leagueId={leagueId} leagueName={leagueName} role="member" />
        <View style={s.rule} />
        <InviteRow leagueId={leagueId} leagueName={leagueName} role="admin" />
      </Widget>

      {items.length === 0 ? <T size={13} tone="faint">No pending requests.</T> : (
        <Widget bodyStyle={s.flush} header={
          <T weight="bodyMedium" tone="text">Waiting for you <T tone="faint">{`(${items.length})`}</T></T>
        }>
          {items.map((item, i) => (
            <View key={item.kind === 'join' ? item.request.id : item.claim.id} style={i > 0 && s.rule}>
              <ReviewCard leagueId={leagueId} item={item} roster={data.roster} reload={reload} />
            </View>
          ))}
        </Widget>
      )}

      <Members leagueId={leagueId} members={data.members} reload={reload} />
    </View>
  )
}

/**
 * A new link replaces the last one of its kind, so one is only made when it is
 * asked for. Opening this screen must not break a link already sent out.
 */
function InviteRow({ leagueId, leagueName, role }: { leagueId: string; leagueName: string; role: InviteRole }) {
  const [invite, setInvite] = useState<{ link: string; expiresAt: string | null } | null>(null)
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function withLink(fresh: boolean, use?: (link: string) => Promise<unknown>) {
    setBusy(true)
    setError(null)
    try {
      const current = !fresh && invite ? invite : await api<{ link: string; expiresAt: string | null }>('/api/invites', 'POST', { gameId: leagueId, role })
      setInvite(current)
      await use?.(current.link)
    } catch (err) {
      setError(errorText(err))
    }
    setBusy(false)
  }

  const copy = () => withLink(false, async (link) => {
    await Clipboard.setStringAsync(link)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  })

  return (
    <View style={s.invite}>
      <View style={{ gap: 3 }}>
        <T size={13} weight="medium" tone="text">{role === 'member' ? 'Member link' : 'Admin link'}</T>
        <Label weight="monoRegular" track={0.12}>
          {`Joins as ${role}${busy ? ' · Generating…' : invite?.expiresAt ? ` · ${expiry(invite.expiresAt)}` : ''}`}
        </Label>
      </View>
      <Row>
        <Button small kind="accent" title={copied ? 'Copied' : 'Copy'} label={`Copy ${role} link`} disabled={busy}
          icon={<Icon name={copied ? 'check' : 'copy'} size={12} tint={color.skyLight} />} onPress={copy} />
        <Button small kind="outline" title="Share" label={`Share ${role} link`} disabled={busy}
          icon={<Icon name="share" size={12} />} onPress={() => withLink(false, (link) => send(`Join ${leagueName} on Craft Football: ${link}`))} />
        {invite && (
          <Button small kind="quiet" title="Regenerate" label={`Regenerate ${role} link`} disabled={busy}
            icon={<Icon name="refresh-cw" size={12} />} onPress={() => withLink(true)} />
        )}
      </Row>
      {error ? <T size={12} tone="red">{error}</T> : null}
    </View>
  )
}

function expiry(iso: string): string {
  const d = new Date(iso)
  return `Expires ${d.getDate()} ${d.toLocaleString('en-GB', { month: 'short' })} ${d.getFullYear()}`
}

/** One join request or claim: who they are, who they will play as, decline or approve. */
function ReviewCard({ leagueId, item, roster, reload }: { leagueId: string; item: ReviewItem; roster: PlayerAttribute[]; reload: Reload }) {
  const { busy, error, setError, write } = useWrite(reload)
  const [playsAs, setPlaysAs] = useState<PlaysAs>(() => initialPlaysAs(item))
  const [search, setSearch] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)

  const person = item.kind === 'join' ? item.request : item.claim
  const join = item.kind === 'join' ? item.request : null
  const name = person.display_name || person.email || 'Member'
  const path = `/api/league/${leagueId}/${join ? 'join-requests' : 'player-claims'}/${person.id}`
  const problem = reviewProblem(playsAs, roster, person.user_id)
  const warn = problem?.kind === 'clash' || problem?.kind === 'linked'
  const query = search.trim().toLowerCase()
  const squad = roster.filter((p) => p.name.toLowerCase().includes(query))

  const choose = (next: PlaysAs) => { setPlaysAs(next); setError(null) }
  const openList = () => { setSearch(''); choose({ mode: 'list' }) }
  const linkedElsewhere = (p: PlayerAttribute) => !!p.linked_user_id && p.linked_user_id !== person.user_id
  const existing = playsAs.mode === 'existing' ? roster.find((p) => p.name === playsAs.name) : undefined

  return (
    <View style={{ padding: 16, gap: 12 }}>
      <Row gap={12} style={{ alignItems: 'flex-start' }}>
        <View style={s.avatar}><T weight="mono" size={10} tone="muted" maxFontSizeMultiplier={1.2}>{getInitials(name)}</T></View>
        <View style={{ flex: 1 }}>
          <Row>
            <T weight="bodyMedium" tone="text" numberOfLines={1} style={{ flex: 1 }}>{name}</T>
            <T weight="monoRegular" size={10} tone="ghost">{timeAgo(person.created_at)}</T>
          </Row>
          {person.email ? <T size={12} tone="faint" numberOfLines={1}>{person.email}</T> : null}
          {!join ? <T size={12} tone="muted" style={{ marginTop: 4 }}>Wants to link to a player</T>
            : join.message ? (
              <Pressable accessibilityRole="button" accessibilityState={{ expanded: noteOpen }} hitSlop={6} onPress={() => setNoteOpen(!noteOpen)} style={{ marginTop: 4 }}>
                <T size={12} tone="muted" numberOfLines={noteOpen ? undefined : 2} style={{ fontStyle: 'italic' }}>{`“${join.message}”`}</T>
              </Pressable>
            ) : null}
        </View>
      </Row>

      <View style={[s.playsAs, warn && { borderColor: alpha(color.warning, 40) }]}>
        <Row>
          <Label track={0.16}>{playsAs.mode === 'new' ? 'Plays as · new player' : 'Plays as'}</Label>
          {playsAs.mode === 'existing' && playsAs.name === person.player_name && <Badge size={8}>Their pick</Badge>}
        </Row>

        {playsAs.mode === 'existing' && (
          <>
            <Row>
              <T weight="bodyMedium" tone={warn ? 'warning' : 'text'} style={{ flex: 1 }}>
                {playsAs.name}
                {existing && <T tone="faint">{` · ${gamesLabel(existing.played ?? 0)}`}</T>}
              </T>
              <TextLink onPress={openList}>Change</TextLink>
            </Row>
            {problem?.kind === 'linked' && <T size={12} tone="warning">{`${problem.player.name} is already linked to ${problem.player.linked_display_name}.`}</T>}
          </>
        )}

        {playsAs.mode === 'list' && (
          <>
            {join?.played_before === true && !join.player_name && (
              <T size={11} tone="muted">They've played before but couldn't find their name.</T>
            )}
            <Field placeholder="Search the squad…" value={search} onChangeText={setSearch} autoCorrect={false} style={{ backgroundColor: color.surface }} />
            <View style={s.list}>
              {squad.length === 0 ? (
                <T size={12} tone="faint" style={{ padding: 12 }}>{query ? 'No players match that search.' : 'No players in the squad yet.'}</T>
              ) : squad.map((p, i) => (
                <Pressable key={p.name} accessibilityRole="button" accessibilityState={{ disabled: linkedElsewhere(p) }} disabled={linkedElsewhere(p)}
                  onPress={() => choose({ mode: 'existing', name: p.name })}
                  style={({ pressed }) => [s.option, i > 0 && s.rule, pressed && { backgroundColor: color.surface3 }, linkedElsewhere(p) && { opacity: 0.5 }]}>
                  <T tone="text3" style={{ flexShrink: 1 }}>{p.name}</T>
                  <T size={12} tone="faint" style={{ flexShrink: 1 }}>{linkedElsewhere(p) ? `Linked to ${p.linked_display_name}` : gamesLabel(p.played ?? 0)}</T>
                </Pressable>
              ))}
            </View>
            <TextLink onPress={() => choose({ mode: 'new', name: search.trim() || person.display_name || '' })}>+ Not in the list? Add as a new player</TextLink>
          </>
        )}

        {playsAs.mode === 'new' && (
          <>
            <Field accessibilityLabel="New player's name" value={playsAs.name} onChangeText={(next) => choose({ mode: 'new', name: next })} maxLength={50} autoCorrect={false}
              style={[{ backgroundColor: color.surface }, warn && { borderColor: color.warning }]} />
            {problem?.kind === 'clash' ? (
              <>
                <T size={12} tone="warning">{`There's already a ${problem.player.name} in the squad.`}</T>
                {!linkedElsewhere(problem.player) && (
                  <TextLink onPress={() => choose({ mode: 'existing', name: problem.player.name })}>{`Link to ${problem.player.name} instead`}</TextLink>
                )}
              </>
            ) : (
              <T size={11} tone="ghost">{`${join?.played_before === false ? "They said they're new. " : ''}Added to the squad when you approve.`}</T>
            )}
            <TextLink onPress={openList}>Already in the squad? Pick them</TextLink>
          </>
        )}
      </View>

      <Row style={{ justifyContent: 'space-between' }}>
        <Button small kind="quiet" title={busy === 'decline' ? 'Declining…' : 'Decline'} label={`Decline ${name}`} disabled={!!busy}
          onPress={() => write('decline', `${path}/review`, 'POST', { action: join ? 'declined' : 'rejected' })} />
        <Button small title={busy === 'approve' ? 'Approving…' : 'Approve'} label={`Approve ${name}`} disabled={!!busy || !!problem}
          onPress={() => playsAs.mode !== 'list' && write('approve', `${path}/approve`, 'POST', { player_name: playsAs.name.trim(), create_player: playsAs.mode === 'new' })} />
      </Row>
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
    </View>
  )
}

function TextLink({ children, onPress }: { children: string; onPress: () => void }) {
  return (
    <Pressable accessibilityRole="button" hitSlop={12} onPress={onPress} style={{ alignSelf: 'flex-start' }}>
      <T size={12} tone="sky">{children}</T>
    </Pressable>
  )
}

function Members({ leagueId, members, reload }: { leagueId: string; members: LeagueMember[]; reload: Reload }) {
  const { busy, error, write } = useWrite(reload)
  const [removing, setRemoving] = useState<LeagueMember | null>(null)
  const [linking, setLinking] = useState<string | null>(null)
  const url = `/api/league/${leagueId}/members`

  async function remove(member: LeagueMember) {
    setRemoving(null)
    await write(`remove-${member.user_id}`, url, 'PATCH', { action: 'remove', user_id: member.user_id })
  }

  return (
    <View style={{ gap: 12 }}>
      <Label accessibilityRole="header">League members</Label>
      {error ? <T accessibilityLiveRegion="polite" size={12} tone="red">{error}</T> : null}
      <View style={s.card}>
        {members.map((m, i) => {
          const name = m.display_name || m.email
          return (
            <View key={m.user_id} style={i > 0 && s.rule}>
              <View style={s.member}>
                <Row>
                  <View style={{ flex: 1, gap: 2 }}>
                    <T size={13} weight="medium" tone="text" numberOfLines={1}>{name}</T>
                    {m.display_name ? <T weight="monoRegular" size={9.5} tone="faint" numberOfLines={1} style={{ letterSpacing: 0.6 }}>{m.email}</T> : null}
                  </View>
                  {m.role !== 'creator' && (
                    <Pressable accessibilityRole="button" accessibilityLabel={`Remove ${name}`} disabled={!!busy} hitSlop={8} onPress={() => setRemoving(m)} style={[s.bin, !!busy && { opacity: 0.5 }]}>
                      <Icon name="trash-2" size={14} tint={color.red} />
                    </Pressable>
                  )}
                </Row>
                <Row style={{ flexWrap: 'wrap' }}>
                  {m.linked_player_name ? <Badge kind="lime" dot size={8.5}>{`Linked · ${m.linked_player_name}`}</Badge>
                    : <PlayerPill dashed name="+ Link player" onPress={() => setLinking(linking === m.user_id ? null : m.user_id)} />}
                  {m.role === 'creator' ? <Badge kind="lime" size={8.5}>Creator</Badge> : (
                    <View style={{ width: 150 }}>
                      <Segments label={`Role for ${name}`} height={30} disabled={!!busy} value={m.role}
                        options={[{ value: 'member', label: 'Member' }, { value: 'admin', label: 'Admin' }]}
                        onChange={(role) => write(`role-${m.user_id}`, url, 'PATCH', { action: 'set_role', user_id: m.user_id, role })} />
                    </View>
                  )}
                </Row>
              </View>
              {linking === m.user_id && (
                <PlayerClaimPicker leagueId={leagueId} busy={busy === 'link'} footer="Select the player name to link to this member's account."
                  onCancel={() => setLinking(null)}
                  onClaim={async (player) => {
                    if (await write('link', `/api/league/${leagueId}/player-claims/assign`, 'POST', { user_id: m.user_id, player_name: player })) setLinking(null)
                  }} />
              )}
            </View>
          )
        })}
      </View>
      <Label weight="monoRegular" track={0.14} tone="ghost">{`${members.length} ${members.length === 1 ? 'member' : 'members'} total`}</Label>

      {removing && (
        <Dialog band={false} title="Remove member?" onClose={() => setRemoving(null)} footer={
          <>
            <Button kind="outline" title="Cancel" onPress={() => setRemoving(null)} />
            <Button kind="danger" title="Remove" onPress={() => remove(removing)} />
          </>
        }>
          <T size={13} tone="muted" style={{ lineHeight: 20 }}>
            <T size={13} weight="medium" tone="text">{removing.display_name || removing.email}</T> will lose access to this league immediately.
          </T>
        </Dialog>
      )}
    </View>
  )
}

const s = StyleSheet.create({
  flush: { paddingHorizontal: 0, paddingVertical: 0 },
  rule: { borderTopWidth: 1, borderColor: color.borderSoft },
  invite: { gap: 10, paddingHorizontal: 18, paddingVertical: 13 },
  avatar: { width: 32, height: 32, borderRadius: 16, borderWidth: 1, borderColor: color.borderStrong, backgroundColor: color.surface2, alignItems: 'center', justifyContent: 'center' },
  playsAs: { gap: 8, borderWidth: 1, borderColor: color.border, borderRadius: 8, backgroundColor: color.surface2, paddingHorizontal: 12, paddingVertical: 10 },
  list: { borderWidth: 1, borderColor: color.border, borderRadius: 8, overflow: 'hidden' },
  option: { minHeight: 44, flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8 },
  card: { borderWidth: 1, borderColor: color.border, borderRadius: radius.card, backgroundColor: color.surface, overflow: 'hidden' },
  member: { gap: 10, paddingHorizontal: 18, paddingVertical: 12 },
  bin: { width: 30, height: 30, alignItems: 'center', justifyContent: 'center' },
})
