import { computeRecords } from '@/lib/records'
import type { LeagueRecord } from '@/lib/types'
import { useState } from 'react'
import { LeagueScreen, type LeagueView } from '~/ui/LeagueScreen'
import { Card, Label, Row, T } from '~/ui'
import { MembersOnly } from './honours'

export default function Records() {
  return (
    <LeagueScreen>
      {(view) => (view.tier === 'public' ? <MembersOnly signedIn={view.isAuthenticated} /> : <Body {...view} />)}
    </LeagueScreen>
  )
}

function RecordRow({ record }: { record: LeagueRecord }) {
  const [open, setOpen] = useState(false)
  return (
    <Card onPress={record.top.length ? () => setOpen(!open) : undefined} label={record.label}>
      <Label tone={record.badge === 'live' ? 'lime' : 'faint'}>{record.badge ? `${record.label} · ${record.badge.replace('_', ' ')}` : record.label}</Label>
      <Row>
        <T weight="bold" size={16} style={{ flex: 1 }}>{record.holderLabel}</T>
        <T weight="mono" size={20} tone="sky">{record.value}</T>
      </Row>
      {record.note ? <T tone="faint" size={12}>{record.note}</T> : null}
      {open && record.top.map((e, i) => (
        <Row key={`${e.name}-${i}`}>
          <T tone="faint" weight="mono" style={{ width: 22 }}>{i + 1}</T>
          <T style={{ flex: 1 }}>{e.name}</T>
          <T tone="muted" size={13}>{[e.sub, e.value].filter(Boolean).join(' · ')}</T>
        </Row>
      ))}
      {open && record.foot ? <T tone="faint" size={11}>{record.foot}</T> : null}
    </Card>
  )
}

function Body({ weeks }: LeagueView) {
  const data = computeRecords(weeks)
  const section = (title: string, rows: LeagueRecord[]) => rows.length > 0 && (
    <>
      <T weight="heading" size={18} tone="text">{title}</T>
      {rows.map((r) => <RecordRow key={r.key} record={r} />)}
    </>
  )
  return (
    <>
      <T tone="faint" center>{`${data.totalGames} games played`}</T>
      {section('Career records', data.career)}
      {section('Streaks', [...data.streaks, ...(data.waitForWin ? [data.waitForWin] : [])])}
      <T weight="heading" size={18} tone="text">Trophy cabinet</T>
      <Card>
        {data.titles.length === 0 && <T tone="muted">No quarters won yet.</T>}
        {data.titles.map((t) => (
          <Row key={t.key}>
            <T style={{ flex: 1 }}>{`${t.name}${t.shared ? ' (shared)' : ''}`}</T>
            <T tone="muted" size={12}>{t.quarters}</T>
            <T weight="mono" tone="amber">{String(t.count)}</T>
          </Row>
        ))}
      </Card>
      {section('Partnerships & rivalries', data.duos)}
      {data.rivalry && (
        <Card>
          <Label>Rivalry</Label>
          <T>{`${data.rivalry.leader.name} ${data.rivalry.leader.wins} – ${data.rivalry.trailer.wins} ${data.rivalry.trailer.name}`}</T>
          <T tone="faint" size={12}>{`${data.rivalry.games} meetings · ${data.rivalry.draws} draws`}</T>
        </Card>
      )}
      <T weight="heading" size={18} tone="text">Milestones</T>
      <Card>
        {data.milestones.map((m) => <T key={m.threshold}>{`${m.threshold}+ games: ${m.players} ${m.players === 1 ? 'player' : 'players'}`}</T>)}
      </Card>
      {data.nextMilestone && <RecordRow record={data.nextMilestone} />}
      <T weight="heading" size={18} tone="text">Match records</T>
      <Card>
        {data.biggestWin && <T>{`Biggest win: ${data.biggestWin.margin} goals on ${data.biggestWin.date}`}</T>}
        <T>{`Team A ${data.teamAB.teamA} wins · Team B ${data.teamAB.teamB} wins · ${data.teamAB.draws} draws`}</T>
      </Card>
    </>
  )
}
