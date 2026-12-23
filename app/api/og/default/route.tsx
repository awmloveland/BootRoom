import { canonicalImageRedirect, genericImageResponse } from '@/lib/ogImage'

export const runtime = 'nodejs'

const DEFAULT_CACHE_CONTROL = 'public, max-age=3600, s-maxage=86400'

/** GET — the site-wide default link-preview image. */
export async function GET(request: Request) {
  return canonicalImageRedirect(request, []) ?? genericImageResponse(DEFAULT_CACHE_CONTROL)
}
