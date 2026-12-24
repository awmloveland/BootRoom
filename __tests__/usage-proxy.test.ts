import { NextRequest } from 'next/server'
import { proxy } from '@/proxy'

it('passes usage counts to PostHog in the EU without the session', async () => {
  const res = await proxy(new NextRequest('https://craft-football.com/ingest/e?compression=gzip-js', {
    method: 'POST',
    headers: { cookie: 'sb-ref-auth-token=secret', authorization: 'Bearer secret', 'user-agent': 'Safari', 'x-forwarded-for': '1.2.3.4' },
  }))
  expect(res.headers.get('x-middleware-rewrite')).toBe('https://eu.i.posthog.com/e/?compression=gzip-js')
  const passedOn = res.headers.get('x-middleware-override-headers')?.split(',') ?? []
  expect(passedOn).toEqual(expect.arrayContaining(['host', 'user-agent', 'x-forwarded-for']))
  expect(passedOn).not.toContain('cookie')
  expect(passedOn).not.toContain('authorization')
})

it('passes nothing else under /ingest', async () => {
  const res = await proxy(new NextRequest('https://craft-football.com/ingest/array/config.js'))
  expect(res.headers.get('x-middleware-rewrite')).toBeNull()
})
