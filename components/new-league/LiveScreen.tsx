// components/new-league/LiveScreen.tsx
import Link from 'next/link'
import { cookies, headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { getAuthAndRole, getGameBySlug, getWeeks } from '@/lib/fetchers'
import { createServiceClient } from '@/lib/supabase/service'
import { dayNameToIndex, formatLongFixtureDate, getPlayedWeeks, nextOccurrenceAfterToday } from '@/lib/dates'
import { getNextWeekNumber, leagueLandingPath, seasonOfDate, VIEWPORT_COOKIE } from '@/lib/utils'
import { OUTLINE_BUTTON, StepShell } from './StepShell'
import { LiveShareCard } from './LiveShareCard'
import { Confetti } from './Confetti'

/** The screen after creation. Admins only; everyone else goes to the league itself. */
export async function LiveScreen({ slug }: { slug: string }) {
  const game = await getGameBySlug(slug)
  if (!game) notFound()

  const landing = leagueLandingPath(slug, (await headers()).get('user-agent'), (await cookies()).get(VIEWPORT_COOKIE)?.value)
  const { userRole, viewOnly } = await getAuthAndRole(game.id)
  if (viewOnly || (userRole !== 'creator' && userRole !== 'admin')) redirect(landing)

  const service = createServiceClient()
  const [{ data: roster }, { data: claims }, weeks] = await Promise.all([
    service.from('player_attributes').select('name').eq('game_id', game.id).order('name'),
    service.from('player_claims').select('player_name, admin_override_name').eq('game_id', game.id).eq('status', 'approved'),
    getWeeks(game.id),
  ])
  const claimed = new Set((claims ?? []).map((c) => (c.admin_override_name as string | null) ?? (c.player_name as string)))
  const names = (roster ?? []).map((r) => r.name as string).filter((n) => !claimed.has(n))

  const dayIndex = dayNameToIndex(game.day)
  const nextDate = dayIndex === null ? null : nextOccurrenceAfterToday(dayIndex)
  const played = getPlayedWeeks(weeks).length

  // The canvas sits outside the shell: a transform on an animated ancestor would make it the
  // containing block for the fixed canvas and squash the burst into that box.
  return (
    <>
    <Confetti />
    <StepShell
      eyebrow={
        <span className="inline-flex items-center gap-2 rounded-full border border-[#bef264]/40 bg-[#bef264]/10 px-3 py-1 font-plex text-[9px] font-bold uppercase tracking-[.18em] text-[#bef264]">
          <span className="size-1.5 animate-pulse rounded-full bg-[#bef264]" />
          League created
        </span>
      }
      title={<>{game.name}<br /><span className="text-[#bef264]">is live.</span></>}
      sub={nextDate ? `${played > 0 ? `${played} ${played === 1 ? 'game' : 'games'} imported. ` : ''}Week ${getNextWeekNumber(weeks, seasonOfDate(nextDate))} is in the diary for ${formatLongFixtureDate(nextDate)}.` : 'Set a match day in Settings to put week 1 in the diary.'}
      action={<Link href={landing} className={OUTLINE_BUTTON}>Go to {game.name}</Link>}
      rise
    >
      <LiveShareCard leagueName={game.name} url={`https://craft-football.com/${slug}`} names={names} day={game.day} />
    </StepShell>
    </>
  )
}
