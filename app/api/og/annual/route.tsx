import { loadSharedAnnual } from '@/lib/shareLinksServer'
import { canonicalImageRedirect, tableImageResponse } from '@/lib/ogImage'

export const runtime = 'nodejs'

/** GET ?t=<token> — the link-preview image for a shared full-year table. */
export async function GET(request: Request) {
  const redirect = canonicalImageRedirect(request, ['t'])
  if (redirect) return redirect
  return tableImageResponse(loadSharedAnnual(new URL(request.url).searchParams.get('t')))
}
