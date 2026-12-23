import type { ReactElement } from 'react'
import { ImageResponse } from 'next/og'
import { loadOgFonts } from '@/lib/ogFonts'
import { GenericShareImage, OG_SIZE } from '@/components/og/frame'
import { TableImage } from '@/components/og/TableShareImage'
import type { SharedTable } from '@/lib/types'

// A null image can stand in for a transient DB error, so don't pin the generic card at the CDN.
export const GENERIC_CACHE_CONTROL = 'public, max-age=60, s-maxage=60'

/**
 * A redirect to the same image without the query parameters it does not read,
 * or null when there are none. The CDN caches each image by its full address,
 * so without this anyone could have the same picture drawn afresh on every
 * request by adding a made-up parameter. `keep` can also reject a value.
 */
export function canonicalImageRedirect(
  request: Request,
  allowed: readonly string[],
  keep: (key: string, value: string) => boolean = () => true
): Response | null {
  const url = new URL(request.url)
  const kept = new URLSearchParams()
  let dropped = false
  for (const [key, value] of url.searchParams) {
    if (allowed.includes(key) && !kept.has(key) && keep(key, value)) kept.set(key, value)
    else dropped = true
  }
  if (!dropped) return null
  const query = kept.toString()
  return new Response(null, { status: 308, headers: { Location: query ? `${url.pathname}?${query}` : url.pathname } })
}

let genericPng: Promise<ArrayBuffer> | null = null

/**
 * The generic card, drawn once per server instance and then served from
 * memory. Every bad or missing token gets this card, so a flood of made-up
 * tokens must not cost a fresh drawing each.
 */
export async function genericImageResponse(cacheControl = GENERIC_CACHE_CONTROL): Promise<Response> {
  genericPng ??= loadOgFonts()
    .then((fonts) => new ImageResponse(<GenericShareImage />, { ...OG_SIZE, fonts }).arrayBuffer())
    .catch((err) => {
      genericPng = null // retry on the next request
      throw err
    })
  return new Response(await genericPng, { headers: { 'Content-Type': 'image/png', 'Cache-Control': cacheControl } })
}

/**
 * The PNG for a link preview. `image` resolves to the element to draw, or to
 * null for the generic card. Always a 200 PNG; only a font read failure
 * surfaces as an (uncached) error.
 */
export async function shareImageResponse(
  image: Promise<ReactElement | null>,
  cacheControl: string
): Promise<Response> {
  const element = await image
  if (!element) return genericImageResponse()
  return new ImageResponse(element, { ...OG_SIZE, fonts: await loadOgFonts(), headers: { 'Cache-Control': cacheControl } })
}

/** The PNG for a shared quarter or full-year table. A finished table rarely changes; a live one moves every game. */
export async function tableImageResponse(loading: Promise<SharedTable | null>): Promise<Response> {
  const table = await loading
  return shareImageResponse(
    Promise.resolve(table && <TableImage table={table} />),
    table?.live ? 'public, max-age=60, s-maxage=60' : 'public, max-age=300, s-maxage=3600'
  )
}
