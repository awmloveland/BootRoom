import { ImageResponse } from 'next/og'
import { loadInvitePreview, loadSharedAnnual, loadSharedLeague, loadSharedQuarter, loadSharedResult } from '@/lib/shareLinksServer'
import { loadOgFonts } from '@/lib/ogFonts'
import { GenericShareImage } from '@/components/og/frame'
import { ResultImage } from '@/components/og/ResultShareImage'
import { TableImage } from '@/components/og/TableShareImage'
import { LeagueImage } from '@/components/og/LeagueShareImage'
import { InviteImage } from '@/components/og/InviteShareImage'

jest.mock('next/og', () => ({ ImageResponse: jest.fn() }))
jest.mock('@/lib/ogFonts', () => ({ loadOgFonts: jest.fn() }))
jest.mock('@/lib/shareLinksServer', () => ({
  loadSharedResult: jest.fn(),
  loadSharedQuarter: jest.fn(),
  loadSharedAnnual: jest.fn(),
  loadSharedLeague: jest.fn(),
  loadInvitePreview: jest.fn(),
}))

import { GET as resultGET } from '@/app/api/og/result/route'
import { GET as quarterGET } from '@/app/api/og/quarter/route'
import { GET as annualGET } from '@/app/api/og/annual/route'
import { GET as leagueGET } from '@/app/api/og/league/route'
import { GET as inviteGET } from '@/app/api/og/invite/route'
import { GET as defaultGET } from '@/app/api/og/default/route'

const SENTINEL = { sentinel: true, arrayBuffer: async () => new ArrayBuffer(8) }
const GENERIC_CACHE = 'public, max-age=60, s-maxage=60'

beforeEach(() => {
  jest.resetAllMocks()
  ;(loadOgFonts as jest.Mock).mockResolvedValue([])
  ;(ImageResponse as unknown as jest.Mock).mockImplementation(function () {
    return SENTINEL
  })
})

/** A 200 PNG served from memory: the generic card. */
function expectGenericCard(res: Response, cache: string) {
  expect(res.status).toBe(200)
  expect(res.headers.get('Content-Type')).toBe('image/png')
  expect(res.headers.get('Cache-Control')).toBe(cache)
}

function lastRender() {
  const [element, options] = (ImageResponse as unknown as jest.Mock).mock.calls[0]
  return { element, options }
}

const CASES = [
  { name: 'result', GET: resultGET, loader: loadSharedResult, param: 't', component: ResultImage, prop: 'result', cache: 'public, max-age=300, s-maxage=3600' },
  { name: 'quarter', GET: quarterGET, loader: loadSharedQuarter, param: 't', component: TableImage, prop: 'table', cache: 'public, max-age=300, s-maxage=3600' },
  { name: 'annual', GET: annualGET, loader: loadSharedAnnual, param: 't', component: TableImage, prop: 'table', cache: 'public, max-age=300, s-maxage=3600' },
  { name: 'league', GET: leagueGET, loader: loadSharedLeague, param: 't', component: LeagueImage, prop: 'league', cache: 'public, max-age=300, s-maxage=900' },
  { name: 'invite', GET: inviteGET, loader: loadInvitePreview, param: 'token', component: InviteImage, prop: 'invite', cache: 'public, max-age=300, s-maxage=900' },
]

describe.each(CASES)('GET /api/og/$name', ({ name, GET, loader, param, component, prop, cache }) => {
  it('draws the image for a token that resolves', async () => {
    const data = { leagueName: 'The Boot Room' }
    ;(loader as jest.Mock).mockResolvedValue(data)
    await expect(GET(new Request(`http://localhost/api/og/${name}?${param}=abc`))).resolves.toBe(SENTINEL)
    expect(loader).toHaveBeenCalledWith('abc')
    const { element, options } = lastRender()
    expect(element.type).toBe(component)
    expect(element.props[prop]).toBe(data)
    expect(options).toEqual(expect.objectContaining({ width: 1200, height: 630, headers: { 'Cache-Control': cache } }))
  })

  it('draws the generic card, briefly cached, when it does not', async () => {
    ;(loader as jest.Mock).mockResolvedValue(null)
    expectGenericCard(await GET(new Request(`http://localhost/api/og/${name}`)), GENERIC_CACHE)
    expect(loader).toHaveBeenCalledWith(null)
  })

  it('redirects away parameters it does not read, without loading or drawing anything', async () => {
    const res = await GET(new Request(`http://localhost/api/og/${name}?${param}=abc&junk=1&${param}=again`))
    expect(res.status).toBe(308)
    expect(res.headers.get('Location')).toBe(`/api/og/${name}?${param}=abc`)
    expect(loader).not.toHaveBeenCalled()
    expect(ImageResponse).not.toHaveBeenCalled()
  })
})

describe('GET /api/og/league', () => {
  it('keeps a known page and drops an unknown one', async () => {
    ;(loadSharedLeague as jest.Mock).mockResolvedValue({ leagueName: 'The Boot Room' })
    await expect(leagueGET(new Request('http://localhost/api/og/league?t=abc&page=players'))).resolves.toBe(SENTINEL)
    const res = await leagueGET(new Request('http://localhost/api/og/league?t=abc&page=made-up'))
    expect(res.status).toBe(308)
    expect(res.headers.get('Location')).toBe('/api/og/league?t=abc')
  })
})

describe('the generic card', () => {
  it('is drawn once and then served from memory', async () => {
    jest.resetModules()
    const { ImageResponse: FreshImageResponse } = await import('next/og')
    const { loadOgFonts: freshFonts } = await import('@/lib/ogFonts')
    const { genericImageResponse } = await import('@/lib/ogImage')
    ;(freshFonts as jest.Mock).mockResolvedValue([])
    ;(FreshImageResponse as unknown as jest.Mock).mockImplementation(function () {
      return SENTINEL
    })
    await genericImageResponse()
    await genericImageResponse()
    expect(FreshImageResponse).toHaveBeenCalledTimes(1)
    const [element] = (FreshImageResponse as unknown as jest.Mock).mock.calls[0]
    expect(element.type.name).toBe(GenericShareImage.name)
  })
})

it('caches a live table only briefly', async () => {
  ;(loadSharedQuarter as jest.Mock).mockResolvedValue({ leagueName: 'The Boot Room', live: true })
  await quarterGET(new Request('http://localhost/api/og/quarter?t=abc'))
  expect(lastRender().options.headers).toEqual({ 'Cache-Control': GENERIC_CACHE })
})

describe('GET /api/og/default', () => {
  it('draws the generic card, cached for a day', async () => {
    expectGenericCard(await defaultGET(new Request('http://localhost/api/og/default')), 'public, max-age=3600, s-maxage=86400')
  })

  it('redirects away any parameter', async () => {
    const res = await defaultGET(new Request('http://localhost/api/og/default?v=123'))
    expect(res.status).toBe(308)
    expect(res.headers.get('Location')).toBe('/api/og/default')
  })
})
