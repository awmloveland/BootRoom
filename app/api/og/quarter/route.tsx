import { loadSharedQuarter } from '@/lib/shareLinksServer'
import { tableImageResponse } from '@/lib/ogImage'

export const runtime = 'nodejs'

/** GET ?t=<token> — the link-preview image for a shared quarter. */
export async function GET(request: Request) {
  return tableImageResponse(loadSharedQuarter(new URL(request.url).searchParams.get('t')))
}
