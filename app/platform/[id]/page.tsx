// app/platform/[id]/page.tsx
// One league as the platform admins see it. Gated in the page, like /platform.
export const dynamic = 'force-dynamic'

import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ArrowLeft } from 'lucide-react'
import { getUser } from '@/lib/fetchers'
import { getPlatformLeague } from '@/lib/platformData'
import { formatDay, isPlatformAdmin, leagueStatus } from '@/lib/platform'
import { formatKickoffTime } from '@/lib/dates'
import { Cell, Tag } from '@/components/LeagueList'
import { WinnerBadge } from '@/components/WinnerBadge'
import { ViewLeagueAs } from '@/components/platform/ViewLeagueAs'
import { DeleteLeague } from '@/components/platform/DeleteLeague'
import { CARD, LABEL, NONE, Section, StatusTag } from '@/components/platform/ui'
import { cn } from '@/lib/utils'
import type { GameRole } from '@/lib/types'

export const metadata: Metadata = { title: 'Platform' }

const ROLE_LABEL: Record<GameRole, string> = { creator: 'Creator', admin: 'Admin', member: 'Member' }

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline justify-between gap-4 px-4 py-2.5">
      <dt className={LABEL}>{label}</dt>
      <dd className="min-w-0 truncate font-inter-body text-[13px] text-[#f4f9ff]">{children}</dd>
    </div>
  )
}

export default async function PlatformLeaguePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getUser()
  if (!user || !isPlatformAdmin(user.id)) notFound()
  const { id } = await params

  const detail = await getPlatformLeague(id)
  if (!detail) notFound()
  const { league, members, weeks } = detail
  const kickoff = formatKickoffTime(league.kickoff_time)

  return (
    <main className="px-4 pb-14 pt-9 sm:px-6">
      <div className="mx-auto w-full max-w-2xl">
        <Link
          href="/platform"
          className="inline-flex items-center gap-1.5 font-plex text-[10px] font-bold uppercase tracking-[.14em] text-[#8ba4c4] hover:text-[#f4f9ff]"
        >
          <ArrowLeft className="size-3.5" />
          Platform
        </Link>
        <div className="mt-4 flex items-center gap-2.5">
          <h1 className="min-w-0 truncate text-[26px] font-bold leading-none tracking-[-.035em] text-[#f4f9ff]">{league.name}</h1>
          <StatusTag status={leagueStatus(league)} />
        </div>
        <p className="mt-2.5 truncate font-inter-body text-[13px] text-[#8ba4c4]">craft-football.com/{league.slug}</p>

        <div className={cn(CARD, 'mt-6 grid grid-cols-[1fr_1fr_1fr_auto] divide-x sm:grid-cols-4 [&_p]:whitespace-nowrap divide-[#17263c]')}>
          <Cell label="Members">{league.members}</Cell>
          <Cell label="Players">{league.players}</Cell>
          <Cell label="Results">{league.results}</Cell>
          <Cell label="Last active">{league.last_activity ? formatDay(league.last_activity).slice(0, -5) : NONE}</Cell>
        </div>

        <Section title="View league as">
          <ViewLeagueAs id={league.id} slug={league.slug} />
        </Section>

        <Section title="Details">
          <dl className={cn(CARD, 'divide-y divide-[#17263c]')}>
            <Row label="Created">{formatDay(league.created_at)}</Row>
            <Row label="Creator">
              {[league.creator_name, league.creator_email].filter(Boolean).join(' · ') || 'Creator removed'}
            </Row>
            <Row label="Match day">{[league.day, kickoff].filter(Boolean).join(' · ') || 'Not set'}</Row>
            <Row label="Venue">{league.location ?? 'Not set'}</Row>
          </dl>
        </Section>

        <Section title="Members">
          <div className={cn(CARD, 'divide-y divide-[#17263c]')}>
            {members.length === 0 && <p className="px-4 py-2.5 font-inter-body text-[13px] text-[#8ba4c4]">No members.</p>}
            {members.map((m) => (
              <div key={m.userId} className="flex items-center gap-3 px-4 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-inter-body text-[13px] font-semibold text-[#f4f9ff]">{m.name}</p>
                  <p className="mt-0.5 truncate font-inter-body text-xs text-[#8ba4c4]">
                    {m.email ?? 'No profile'} · joined {formatDay(m.joinedAt)}
                  </p>
                </div>
                <Tag tone={m.role === 'member' ? 'muted' : 'sky'}>{ROLE_LABEL[m.role]}</Tag>
              </div>
            ))}
          </div>
        </Section>

        <Section title="Recent weeks">
          {weeks.length === 0 ? (
            <p className={cn(CARD, 'px-4 py-3 font-inter-body text-[13px] text-[#8ba4c4]')}>No weeks yet.</p>
          ) : (
            <div className={cn(CARD, 'divide-y divide-[#17263c]')}>
              {weeks.map((w) => (
                <div key={w.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <span className="font-plex text-xs font-bold text-[#f4f9ff]">{w.date}</span>
                  {w.status === 'unrecorded' || w.status === 'scheduled' ? (
                    <Tag>{w.status === 'scheduled' ? 'Scheduled' : 'Awaiting result'}</Tag>
                  ) : (
                    <WinnerBadge winner={w.winner} cancelled={w.status === 'cancelled'} dnf={w.status === 'dnf'} />
                  )}
                </div>
              ))}
            </div>
          )}
        </Section>

        <Section title="Danger zone">
          <DeleteLeague
            id={league.id}
            name={league.name}
            slug={league.slug}
            members={league.members}
            players={league.players}
            results={league.results}
          />
        </Section>
      </div>
    </main>
  )
}
