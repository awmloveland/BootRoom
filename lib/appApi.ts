// lib/appApi.ts
// The one way the iOS app's read routes (app/api/app) answer.
import 'server-only'
import { NextResponse } from 'next/server'

/** JSON made for one viewer: no browser, app or CDN may keep it. */
export function privateJson<T>(data: T): NextResponse {
  return NextResponse.json(data, { headers: { 'Cache-Control': 'private, no-store' } })
}

export function notFoundJson(): NextResponse {
  return NextResponse.json({ error: 'Not found' }, { status: 404 })
}
