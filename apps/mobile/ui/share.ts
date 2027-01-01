import { api } from '~/lib/api'
import { Share } from 'react-native'
import { SITE_URL } from '~/lib/env'
import { withShareLink } from '@/lib/shareText'
import type { AppLeague } from '@/lib/appTypes'
import type { ShareLinkRequest } from '@/lib/types'

export async function send(text: string): Promise<void> {
  // Cancelling the share sheet is not an error.
  await Share.share({ message: text }).catch(() => {})
}

/** Shares `text`, swapping its final link for a signed one with a preview when the server gives one. */
export async function sendWithLink(text: string, leagueId: string, request: ShareLinkRequest): Promise<void> {
  const link = await api<{ url?: string }>(`/api/league/${leagueId}/share-link`, 'POST', request).catch(() => null)
  await send(withShareLink(text, link?.url))
}

export const leagueUrl = (slug: string, token: string | null) => `${SITE_URL}/${slug}${token ? `?league=${token}` : ''}`

/** Shares a league's page, signed for its preview picture when the server can be reached. */
export async function shareLeague(slug: string, name: string): Promise<void> {
  const league = await api<AppLeague>(`/api/app/league/${slug}`).catch(() => null)
  await send(`${name} on Craft Football\n${leagueUrl(slug, league?.share.leagueToken ?? null)}`)
}
